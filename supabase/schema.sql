-- ============================================================
-- CƠ SỞ DỮ LIỆU cho web học tiếng Anh (Supabase / PostgreSQL)
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng.
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.app_settings (
  key text primary key,
  value text not null
);

create table if not exists public.teachers (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  role text not null default 'teacher',      -- teacher | admin (để mở rộng nhiều GV / trung tâm)
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  code text not null unique,
  grade int check (grade is null or grade between 1 and 5),   -- khối GV chỉ định: 1..5 (trống = chưa chọn)
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.students add column if not exists grade int;   -- cho CSDL tạo trước 12/2026

-- thiết bị (tài khoản ẩn danh) nào đang đăng nhập là học sinh nào
create table if not exists public.student_devices (
  auth_uid uuid primary key references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  grade int not null check (grade between 1 and 5),
  unit int not null,
  activity text not null,            -- words | choose | repeat | answer
  item_index int not null default 0,
  prompt text,
  expected text,
  transcript text,
  alternatives jsonb,
  engine text,                        -- browser | whisper-local | none ...
  auto_score real,                    -- 0..1, null nếu máy không nghe được
  support_level int not null default 0,
  audio_path text,
  duration_ms int,
  device text,
  teacher_score real,                 -- 0..1 do giáo viên chấm
  teacher_note text,
  scored_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists attempts_student_idx on public.attempts(student_id, grade, unit);

-- ghi chú / nhận xét của giáo viên cho từng học sinh (thêm 12/2026 cho báo cáo mới)
create table if not exists public.student_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references public.teachers(id) on delete cascade default auth.uid(),
  note text not null,
  created_at timestamptz not null default now()
);
create index if not exists student_notes_student_idx on public.student_notes(student_id, created_at desc);
create index if not exists attempts_time_idx on public.attempts(student_id, created_at);

-- ---------- Hàm trợ giúp ----------
create or replace function public.my_student_id() returns uuid
language sql stable security definer set search_path = public as $$
  select student_id from public.student_devices where auth_uid = auth.uid()
$$;

create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.teachers where id = auth.uid())
$$;

create or replace function public.teacher_owns_student(sid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.students s join public.classes c on c.id = s.class_id
    where s.id::text = sid
      and (c.teacher_id = auth.uid()
           or exists(select 1 from public.teachers t where t.id = auth.uid() and t.role = 'admin')))
$$;

create or replace function public.my_grade() returns int
language sql stable security definer set search_path = public as $$
  select s.grade from public.student_devices d join public.students s on s.id = d.student_id
  where d.auth_uid = auth.uid()
$$;

-- ---------- Học sinh đăng nhập bằng mã (sai quá 10 lần/giờ thì tạm khóa) ----------
create table if not exists public.login_failures (
  id bigint generated always as identity primary key,
  auth_uid uuid not null,
  at timestamptz not null default now()
);
create index if not exists login_failures_uid_idx on public.login_failures(auth_uid, at);
alter table public.login_failures enable row level security;   -- không ai đọc/ghi trực tiếp; chỉ hàm bên dưới dùng

create or replace function public.student_login(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if (select count(*) from public.login_failures where auth_uid = auth.uid() and at > now() - interval '1 hour') >= 10 then
    return json_build_object('error', 'too_many_tries');
  end if;
  select st.id, st.name, st.grade, c.name as class_name into s
    from public.students st join public.classes c on c.id = st.class_id
    where upper(st.code) = upper(trim(p_code)) and st.active;
  if not found then
    -- ghi lại lần sai (trả lỗi bằng kết quả, không "raise", để lần sai được lưu lại)
    insert into public.login_failures(auth_uid) values (auth.uid());
    delete from public.login_failures where at < now() - interval '1 day';
    return json_build_object('error', 'invalid_code');
  end if;
  insert into public.student_devices(auth_uid, student_id) values (auth.uid(), s.id)
    on conflict (auth_uid) do update set student_id = excluded.student_id, created_at = now();
  return json_build_object('id', s.id, 'name', s.name, 'grade', s.grade, 'class_name', s.class_name);
end $$;


-- ---------- Đăng ký giáo viên (cần mã mời) ----------
create or replace function public.register_teacher(p_name text, p_invite text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'not_signed_in';
  end if;
  if not exists(select 1 from public.app_settings where key = 'teacher_invite' and value = p_invite) then
    raise exception 'bad_invite';
  end if;
  insert into public.teachers(id, name) values (auth.uid(), p_name)
    on conflict (id) do update set name = excluded.name;
end $$;

-- ---------- Thêm học sinh, tự sinh mã ----------
drop function if exists public.add_students(uuid, text[]);   -- bản cũ chưa có khối lớp
create or replace function public.add_students(p_class uuid, p_names text[], p_grade int default null) returns setof public.students
language plpgsql security definer set search_path = public as $$
declare n text; c text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if not exists(select 1 from public.classes where id = p_class and teacher_id = auth.uid()) then
    raise exception 'not_your_class';
  end if;
  if p_grade is not null and p_grade not between 1 and 5 then raise exception 'bad_grade'; end if;
  foreach n in array p_names loop
    if length(trim(n)) = 0 then continue; end if;
    loop
      c := '';
      for i in 1..6 loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
      exit when not exists(select 1 from public.students where code = c);
    end loop;
    return query insert into public.students(class_id, name, code, grade) values (p_class, trim(n), c, p_grade) returning *;
  end loop;
end $$;

grant execute on function public.student_login(text), public.register_teacher(text, text),
  public.add_students(uuid, text[], int), public.my_student_id(), public.my_grade(), public.is_teacher(),
  public.teacher_owns_student(text) to authenticated;


-- Quyền truy cập bảng (RLS bên dưới vẫn giới hạn từng dòng)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.teachers, public.classes, public.students, public.attempts, public.student_notes to authenticated;

-- ---------- Bảo mật theo dòng (RLS) ----------
alter table public.app_settings enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.student_devices enable row level security;
alter table public.attempts enable row level security;
alter table public.student_notes enable row level security;

drop policy if exists teachers_self on public.teachers;
create policy teachers_self on public.teachers for select using (id = auth.uid());

drop policy if exists classes_own on public.classes;
create policy classes_own on public.classes for all
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid() and public.is_teacher());

drop policy if exists students_teacher on public.students;
create policy students_teacher on public.students for all
  using (public.teacher_owns_student(id::text)) with check (public.teacher_owns_student(id::text));
drop policy if exists students_self on public.students;
create policy students_self on public.students for select using (id = public.my_student_id());

drop policy if exists attempts_insert_self on public.attempts;
create policy attempts_insert_self on public.attempts for insert
  with check (student_id = public.my_student_id() and teacher_score is null
              and (public.my_grade() is null or grade = public.my_grade()));
drop policy if exists attempts_select on public.attempts;
create policy attempts_select on public.attempts for select
  using (student_id = public.my_student_id() or public.teacher_owns_student(student_id::text));
drop policy if exists attempts_teacher_update on public.attempts;
create policy attempts_teacher_update on public.attempts for update
  using (public.teacher_owns_student(student_id::text));
drop policy if exists attempts_teacher_delete on public.attempts;
create policy attempts_teacher_delete on public.attempts for delete
  using (public.teacher_owns_student(student_id::text));

drop policy if exists notes_teacher on public.student_notes;
create policy notes_teacher on public.student_notes for all
  using (public.teacher_owns_student(student_id::text))
  with check (public.teacher_owns_student(student_id::text) and teacher_id = auth.uid());

-- ---------- Kho ghi âm ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recordings', 'recordings', false, 3145728, array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/aac','audio/x-m4a'])
on conflict (id) do nothing;

drop policy if exists rec_insert_self on storage.objects;
create policy rec_insert_self on storage.objects for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = public.my_student_id()::text
              and (public.my_grade() is null or split_part((storage.foldername(name))[2], '-', 1) = public.my_grade()::text));
drop policy if exists rec_select on storage.objects;
create policy rec_select on storage.objects for select to authenticated
  using (bucket_id = 'recordings' and (
    (storage.foldername(name))[1] = public.my_student_id()::text
    or public.teacher_owns_student((storage.foldername(name))[1])));
drop policy if exists rec_delete_teacher on storage.objects;
create policy rec_delete_teacher on storage.objects for delete to authenticated
  using (bucket_id = 'recordings' and public.teacher_owns_student((storage.foldername(name))[1]));

-- Mã mời giáo viên: đổi bằng lệnh
-- update public.app_settings set value = 'MA-MOI' where key = 'teacher_invite';

-- ---------- Phản hồi giọng nói và phụ huynh xác nhận (thêm 12/2026) ----------
-- Yêu cầu xác nhận do giáo viên tạo (cho cả lớp hoặc một số em, có thể gắn với một unit)
create table if not exists public.parent_requests (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade default auth.uid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_ids uuid[],                         -- trống = cả lớp
  message text not null check (length(message) <= 500),
  grade int check (grade is null or grade between 1 and 5),
  unit int,
  due_date date,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists parent_requests_class_idx on public.parent_requests(class_id, created_at desc);

-- Tin nhắn giọng nói: phản hồi của em/ba mẹ, xác nhận của ba mẹ, và lời trả lời của giáo viên
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  kind text not null check (kind in ('feedback', 'confirm', 'reply')),
  sender text not null check (sender in ('child', 'parent', 'teacher')),
  request_id uuid references public.parent_requests(id) on delete set null,   -- xác nhận cho yêu cầu nào
  reply_to uuid references public.feedback(id) on delete cascade,              -- giáo viên trả lời tin nào
  audio_path text,
  transcript text check (transcript is null or length(transcript) <= 2000),     -- máy tự chép lại (tiếng Việt)
  duration_ms int,
  consent boolean not null default false,
  device text,
  seen_at timestamptz,                        -- giáo viên đã nghe
  created_at timestamptz not null default now()
);
create index if not exists feedback_student_idx on public.feedback(student_id, created_at desc);

create or replace function public.my_class_id() returns uuid
language sql stable security definer set search_path = public as $$
  select s.class_id from public.student_devices d join public.students s on s.id = d.student_id
  where d.auth_uid = auth.uid()
$$;
grant execute on function public.my_class_id() to authenticated;

grant select, insert, update, delete on public.parent_requests, public.feedback to authenticated;
alter table public.parent_requests enable row level security;
alter table public.feedback enable row level security;

drop policy if exists preq_teacher on public.parent_requests;
create policy preq_teacher on public.parent_requests for all
  using (exists(select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()))
  with check (teacher_id = auth.uid() and exists(select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()));
drop policy if exists preq_student on public.parent_requests;
create policy preq_student on public.parent_requests for select
  using (class_id = public.my_class_id() and (student_ids is null or public.my_student_id() = any(student_ids)));

drop policy if exists fb_insert_student on public.feedback;
create policy fb_insert_student on public.feedback for insert
  with check (student_id = public.my_student_id() and sender in ('child', 'parent') and kind in ('feedback', 'confirm') and seen_at is null);
drop policy if exists fb_insert_teacher on public.feedback;
create policy fb_insert_teacher on public.feedback for insert
  with check (public.teacher_owns_student(student_id::text) and sender = 'teacher' and kind = 'reply');
drop policy if exists fb_select on public.feedback;
create policy fb_select on public.feedback for select
  using (student_id = public.my_student_id() or public.teacher_owns_student(student_id::text));
drop policy if exists fb_teacher_update on public.feedback;
create policy fb_teacher_update on public.feedback for update
  using (public.teacher_owns_student(student_id::text));
drop policy if exists fb_teacher_delete on public.feedback;
create policy fb_teacher_delete on public.feedback for delete
  using (public.teacher_owns_student(student_id::text));

-- Giáo viên được lưu ghi âm trả lời vào thư mục của học sinh mình (để em nghe được)
drop policy if exists rec_insert_teacher on storage.objects;
create policy rec_insert_teacher on storage.objects for insert to authenticated
  with check (bucket_id = 'recordings' and public.teacher_owns_student((storage.foldername(name))[1]));

-- ======================================================================
-- (gộp từ update-2026-12-gioi-han-gio.sql)
-- CẬP NHẬT 12/2026: giới hạn thời gian học (mặc định 30 phút mỗi lần, 60 phút mỗi ngày, nghỉ 30 phút giữa hai lần).
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng. Không xóa hay đổi dữ liệu cũ nào.
--
-- Cách tính:
--  * Máy của học sinh báo về máy chủ mỗi phút số giây em thật sự học (trang đang mở và em có chạm/bấm, hoặc đang ghi âm).
--  * "Một lần học" kéo dài cho tới khi em nghỉ đủ số phút nghỉ (mặc định 30). Thoát ra vào lại hay đổi máy vẫn tính tiếp.
--  * Số phút mỗi ngày tính theo giờ Việt Nam, theo tài khoản học sinh (đổi máy cũng không vượt được).
--  * Giới hạn: của riêng học sinh (nếu GV đặt) > của lớp (nếu GV đặt) > mặc định 30 / 60 / 30. Đặt 0 = không giới hạn.

alter table public.classes  add column if not exists limit_session_min int check (limit_session_min is null or limit_session_min between 0 and 600);
alter table public.classes  add column if not exists limit_day_min     int check (limit_day_min     is null or limit_day_min     between 0 and 1440);
alter table public.classes  add column if not exists rest_min          int check (rest_min          is null or rest_min          between 0 and 600);
alter table public.students add column if not exists limit_session_min int check (limit_session_min is null or limit_session_min between 0 and 600);
alter table public.students add column if not exists limit_day_min     int check (limit_day_min     is null or limit_day_min     between 0 and 1440);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  day date not null,                                   -- ngày theo giờ Việt Nam
  started_at timestamptz not null default now(),
  last_beat timestamptz not null default now(),
  seconds int not null default 0
);
create index if not exists study_sessions_student_idx on public.study_sessions(student_id, last_beat desc);

grant select on public.study_sessions to authenticated;
alter table public.study_sessions enable row level security;
drop policy if exists study_select on public.study_sessions;
create policy study_select on public.study_sessions for select
  using (student_id = public.my_student_id() or public.teacher_owns_student(student_id::text));
-- học sinh không ghi thẳng vào bảng: chỉ qua hàm study_beat bên dưới (máy chủ tự kiểm tra số giây)

create or replace function public.study_beat(p_seconds int) returns json
language plpgsql security definer set search_path = public as $$
declare
  sid uuid := public.my_student_id();
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  lim_s int; lim_d int; rest int;
  cur public.study_sessions%rowtype;
  add_s int; sess int := 0; dsum int; rest_until timestamptz := null;
begin
  if sid is null then return null; end if;
  select coalesce(s.limit_session_min, c.limit_session_min, 30), coalesce(s.limit_day_min, c.limit_day_min, 60), coalesce(c.rest_min, 30)
    into lim_s, lim_d, rest
    from public.students s join public.classes c on c.id = s.class_id where s.id = sid;
  add_s := greatest(0, least(coalesce(p_seconds, 0), 90));

  select * into cur from public.study_sessions where student_id = sid order by last_beat desc limit 1 for update;
  -- lần học hiện tại còn tiếp tục nếu chưa nghỉ đủ và vẫn trong ngày
  -- (số giây báo lần này là lúc em đang học, không tính vào thời gian nghỉ)
  if found and cur.day = today and now() - cur.last_beat - make_interval(secs => add_s) < make_interval(mins => greatest(rest, 1)) then
    if add_s > 0 then
      -- không cộng quá thời gian thật đã trôi qua kể từ lần báo trước (chặn gửi dồn)
      add_s := least(add_s, ceil(extract(epoch from now() - cur.last_beat))::int + 5);
      update public.study_sessions set seconds = seconds + add_s, last_beat = now() where id = cur.id returning * into cur;
    end if;
    sess := cur.seconds;
  elsif add_s > 0 then
    insert into public.study_sessions(student_id, day, seconds) values (sid, today, add_s) returning * into cur;
    sess := cur.seconds;
  end if;

  select coalesce(sum(seconds), 0) into dsum from public.study_sessions where student_id = sid and day = today;
  if lim_s > 0 and sess >= lim_s * 60 then rest_until := cur.last_beat + make_interval(mins => rest); end if;
  return json_build_object('session_sec', sess, 'day_sec', dsum, 'session_min', lim_s, 'day_min', lim_d, 'rest_min', rest,
                           'rest_until', rest_until, 'now', now());
end $$;
revoke execute on function public.study_beat(int) from public, anon;
grant execute on function public.study_beat(int) to authenticated;

-- (gộp từ update-2026-12-chon-ban-nop.sql)
alter table public.attempts add column if not exists chosen boolean;

create or replace function public.choose_attempt(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare a public.attempts;
begin
  select * into a from public.attempts where id = p_id;
  if a.id is null then return; end if;                       -- lượt nói chưa gửi lên (đang chờ mạng): bỏ qua
  if a.student_id is distinct from public.my_student_id() then raise exception 'not_allowed'; end if;
  update public.attempts set chosen = (id = p_id)
   where student_id = a.student_id and grade = a.grade and unit = a.unit
     and activity = a.activity and item_index = a.item_index
     and (chosen is distinct from (id = p_id));
end $$;

revoke all on function public.choose_attempt(uuid) from public, anon;
grant execute on function public.choose_attempt(uuid) to authenticated;

-- ======================================================================
-- (gộp từ update-2026-12-nhieu-gv.sql)
create table if not exists public.class_teachers (
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (class_id, teacher_id)
);
create index if not exists class_teachers_teacher_idx on public.class_teachers(teacher_id);

-- mỗi lớp đang có: GV tạo lớp là GV phụ trách
insert into public.class_teachers(class_id, teacher_id)
  select id, teacher_id from public.classes
  on conflict do nothing;

alter table public.attempts add column if not exists scored_by uuid references public.teachers(id) on delete set null;

-- ---------- Hàm trợ giúp ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.teachers where id = auth.uid() and role = 'admin')
$$;

create or replace function public.teaches_class(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists(select 1 from public.class_teachers where class_id = cid and teacher_id = auth.uid())
$$;

create or replace function public.teacher_owns_student(sid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.students s where s.id::text = sid and public.teaches_class(s.class_id))
$$;

-- GV cùng phụ trách ít nhất một lớp với mình (để thấy tên nhau, ví dụ "Cô Lan đã chấm")
create or replace function public.is_colleague(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.class_teachers a join public.class_teachers b on a.class_id = b.class_id
                where a.teacher_id = auth.uid() and b.teacher_id = tid)
$$;

-- Lớp mới: người tạo tự thành GV phụ trách
create or replace function public.class_add_creator() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.class_teachers(class_id, teacher_id) values (new.id, new.teacher_id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists class_add_creator on public.classes;
create trigger class_add_creator after insert on public.classes for each row execute function public.class_add_creator();

-- Ghi lại GV nào đã chấm (máy chủ tự ghi, máy GV không tự khai được)
create or replace function public.stamp_scorer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.teacher_score is distinct from old.teacher_score or new.teacher_note is distinct from old.teacher_note)
     and exists(select 1 from public.teachers where id = auth.uid()) then
    new.scored_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists stamp_scorer on public.attempts;
create trigger stamp_scorer before update on public.attempts for each row execute function public.stamp_scorer();

-- Thêm học sinh: GV phụ trách lớp (hoặc admin) được thêm
create or replace function public.add_students(p_class uuid, p_names text[], p_grade int default null) returns setof public.students
language plpgsql security definer set search_path = public as $$
declare n text; c text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if not public.teaches_class(p_class) then raise exception 'not_your_class'; end if;
  if p_grade is not null and p_grade not between 1 and 5 then raise exception 'bad_grade'; end if;
  foreach n in array p_names loop
    if length(trim(n)) = 0 then continue; end if;
    loop
      c := '';
      for i in 1..6 loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
      exit when not exists(select 1 from public.students where code = c);
    end loop;
    return query insert into public.students(class_id, name, code, grade) values (p_class, trim(n), c, p_grade) returning *;
  end loop;
end $$;

-- Danh sách GV của một lớp (email chỉ admin thấy)
create or replace function public.class_teacher_list(p_class uuid)
returns table(id uuid, name text, email text, role text)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, case when public.is_admin() then u.email::text end, t.role
  from public.class_teachers ct join public.teachers t on t.id = ct.teacher_id left join auth.users u on u.id = t.id
  where ct.class_id = p_class and public.teaches_class(p_class)
  order by ct.added_at
$$;

-- Admin: mọi GV đã có tài khoản (để chọn gán vào lớp)
create or replace function public.admin_teachers()
returns table(id uuid, name text, email text, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return query select t.id, t.name, u.email::text, t.role, t.created_at
    from public.teachers t left join auth.users u on u.id = t.id order by t.created_at;
end $$;

-- Admin: xem mã mời GV để gửi cho GV mới
create or replace function public.admin_invite_code() returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return (select value from public.app_settings where key = 'teacher_invite');
end $$;

revoke all on function public.class_teacher_list(uuid), public.admin_teachers(), public.admin_invite_code() from public, anon;
grant execute on function public.is_admin(), public.teaches_class(uuid), public.is_colleague(uuid), public.teacher_owns_student(text),
  public.add_students(uuid, text[], int), public.class_teacher_list(uuid), public.admin_teachers(), public.admin_invite_code() to authenticated;

grant select, insert, delete on public.class_teachers to authenticated;
alter table public.class_teachers enable row level security;

-- ---------- Luật truy cập (RLS) ----------
drop policy if exists ct_select on public.class_teachers;
create policy ct_select on public.class_teachers for select using (public.teaches_class(class_id));
drop policy if exists ct_admin_insert on public.class_teachers;
create policy ct_admin_insert on public.class_teachers for insert with check (public.is_admin());
drop policy if exists ct_admin_delete on public.class_teachers;
create policy ct_admin_delete on public.class_teachers for delete using (public.is_admin());

drop policy if exists teachers_self on public.teachers;
create policy teachers_self on public.teachers for select
  using (id = auth.uid() or public.is_admin() or public.is_colleague(id) or (role = 'admin' and public.is_teacher()));

drop policy if exists classes_own on public.classes;
drop policy if exists classes_select on public.classes;
create policy classes_select on public.classes for select using (public.teaches_class(id));
drop policy if exists classes_insert on public.classes;
create policy classes_insert on public.classes for insert with check (teacher_id = auth.uid() and public.is_admin());
drop policy if exists classes_update on public.classes;
create policy classes_update on public.classes for update using (public.teaches_class(id)) with check (public.teaches_class(id));
drop policy if exists classes_delete on public.classes;
create policy classes_delete on public.classes for delete using (public.is_admin());

drop policy if exists students_teacher on public.students;
drop policy if exists students_t_select on public.students;
create policy students_t_select on public.students for select using (public.teaches_class(class_id));
drop policy if exists students_t_insert on public.students;
create policy students_t_insert on public.students for insert with check (public.teaches_class(class_id));
drop policy if exists students_t_update on public.students;
create policy students_t_update on public.students for update using (public.teaches_class(class_id)) with check (public.teaches_class(class_id));
drop policy if exists students_t_delete on public.students;
create policy students_t_delete on public.students for delete using (public.is_admin());

drop policy if exists attempts_teacher_delete on public.attempts;
create policy attempts_teacher_delete on public.attempts for delete using (public.is_admin());

drop policy if exists notes_teacher on public.student_notes;
drop policy if exists notes_select on public.student_notes;
create policy notes_select on public.student_notes for select using (public.teacher_owns_student(student_id::text));
drop policy if exists notes_insert on public.student_notes;
create policy notes_insert on public.student_notes for insert
  with check (public.teacher_owns_student(student_id::text) and teacher_id = auth.uid());
drop policy if exists notes_change on public.student_notes;
create policy notes_change on public.student_notes for update
  using (teacher_id = auth.uid() and public.teacher_owns_student(student_id::text));
drop policy if exists notes_delete on public.student_notes;
create policy notes_delete on public.student_notes for delete
  using ((teacher_id = auth.uid() or public.is_admin()) and public.teacher_owns_student(student_id::text));

drop policy if exists preq_teacher on public.parent_requests;
drop policy if exists preq_t_select on public.parent_requests;
create policy preq_t_select on public.parent_requests for select using (public.teaches_class(class_id));
drop policy if exists preq_t_insert on public.parent_requests;
create policy preq_t_insert on public.parent_requests for insert with check (teacher_id = auth.uid() and public.teaches_class(class_id));
drop policy if exists preq_t_update on public.parent_requests;
create policy preq_t_update on public.parent_requests for update using (public.teaches_class(class_id)) with check (public.teaches_class(class_id));
drop policy if exists preq_t_delete on public.parent_requests;
create policy preq_t_delete on public.parent_requests for delete using (public.teaches_class(class_id) and (teacher_id = auth.uid() or public.is_admin()));

drop policy if exists fb_teacher_delete on public.feedback;
create policy fb_teacher_delete on public.feedback for delete using (public.is_admin());

-- Xóa ghi âm khỏi máy chủ (dọn dung lượng): chỉ admin
drop policy if exists rec_delete_teacher on storage.objects;
create policy rec_delete_teacher on storage.objects for delete to authenticated
  using (bucket_id = 'recordings' and public.is_admin() and public.teacher_owns_student((storage.foldername(name))[1]));


-- ---------- ĐỔI SAO LẤY QUÀ (update-2026-12-doi-sao.sql) (17/12/2026): thêm bảng ghi số sao học sinh đã quy đổi ra quà ở trung tâm.
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng. Chỉ THÊM bảng mới, không đụng dữ liệu cũ.
--  * Giáo viên chỉ nhập số sao (ngày giờ và người nhập tự ghi).
--  * Giáo viên phụ trách lớp (và quản trị) xem/thêm được cho học sinh của lớp mình; xóa được dòng mình nhập (quản trị xóa được mọi dòng) để sửa khi gõ nhầm.
--  * Học sinh chỉ xem được các lần đổi của chính mình.
create table if not exists public.star_redemptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  stars int not null check (stars > 0 and stars <= 100000),
  teacher_id uuid references public.teachers(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists star_redemptions_student_idx on public.star_redemptions(student_id, created_at desc);
grant select, insert, delete on public.star_redemptions to authenticated;
alter table public.star_redemptions enable row level security;

drop policy if exists redeem_t_select on public.star_redemptions;
create policy redeem_t_select on public.star_redemptions for select using (public.teacher_owns_student(student_id::text));
drop policy if exists redeem_t_insert on public.star_redemptions;
create policy redeem_t_insert on public.star_redemptions for insert
  with check (public.teacher_owns_student(student_id::text) and teacher_id = auth.uid());
drop policy if exists redeem_t_delete on public.star_redemptions;
create policy redeem_t_delete on public.star_redemptions for delete
  using ((teacher_id = auth.uid() or public.is_admin()) and public.teacher_owns_student(student_id::text));
drop policy if exists redeem_self on public.star_redemptions;
create policy redeem_self on public.star_redemptions for select using (student_id = public.my_student_id());


notify pgrst, 'reload schema';
