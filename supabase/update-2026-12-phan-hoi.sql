-- CẬP NHẬT 12/2026: nút "Gửi cho thầy cô" (phản hồi bằng giọng nói) và phụ huynh xác nhận theo yêu cầu của giáo viên.
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng. Không xóa hay đổi dữ liệu cũ nào.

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
