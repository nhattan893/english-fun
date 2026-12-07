-- CẬP NHẬT cho báo cáo giáo viên mới (12/2026): thêm bảng ghi chú giáo viên.
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng.
create table if not exists public.student_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references public.teachers(id) on delete cascade default auth.uid(),
  note text not null,
  created_at timestamptz not null default now()
);
create index if not exists student_notes_student_idx on public.student_notes(student_id, created_at desc);
create index if not exists attempts_time_idx on public.attempts(student_id, created_at);
grant select, insert, update, delete on public.student_notes to authenticated;
alter table public.student_notes enable row level security;
drop policy if exists notes_teacher on public.student_notes;
create policy notes_teacher on public.student_notes for all
  using (public.teacher_owns_student(student_id::text))
  with check (public.teacher_owns_student(student_id::text) and teacher_id = auth.uid());
