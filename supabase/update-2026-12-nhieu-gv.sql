-- ======================================================================
-- CẬP NHẬT 12/2026: NHIỀU GIÁO VIÊN PHỤ TRÁCH MỘT LỚP + TÀI KHOẢN QUẢN TRỊ (ADMIN)
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng.
-- KHÔNG xóa hay sửa bài làm, ghi âm, học sinh, mã HS nào. Chỉ:
--   * thêm bảng class_teachers (GV nào phụ trách lớp nào) và cột attempts.scored_by (GV nào đã chấm);
--   * gán mỗi lớp đang có cho GV đã tạo lớp đó (nên ai đang thấy lớp nào vẫn thấy lớp đó);
--   * đổi luật ai được xem / sửa / xóa gì.
--
-- Quyền sau khi chạy:
--   Admin (teachers.role = 'admin'): thấy mọi lớp, tạo lớp, gán / gỡ GV, xem mã mời GV,
--        xóa và dọn dung lượng dữ liệu.
--   GV phụ trách lớp: thấy học sinh, bài làm, ghi âm của lớp mình; chấm bài; thêm / ẩn học sinh;
--        trả lời phụ huynh; ghi chú. Không thấy lớp khác, không xóa bài làm / ghi âm / học sinh.
--
-- ĐẶT ADMIN: sửa email ở dòng cuối file rồi chạy (chỉ cần một lần).
-- ======================================================================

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

notify pgrst, 'reload schema';

-- ---------- ĐẶT ADMIN (thay email của bạn rồi bỏ hai dấu -- ở đầu dòng dưới) ----------
-- update public.teachers set role = 'admin' where id in (select id from auth.users where lower(email) = lower('EMAIL-CUA-BAN@gmail.com'));
