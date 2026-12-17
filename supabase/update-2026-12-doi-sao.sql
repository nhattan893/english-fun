-- CẬP NHẬT "Đổi sao lấy quà" (17/12/2026): thêm bảng ghi số sao học sinh đã quy đổi ra quà ở trung tâm.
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
