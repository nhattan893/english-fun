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
