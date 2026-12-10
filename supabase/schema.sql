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
