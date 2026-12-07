-- CẬP NHẬT 12/2026: giáo viên chỉ định mỗi học sinh học LỚP 3 hoặc LỚP 4.
-- Học sinh chỉ được học (và chỉ lưu được bài làm) của khối mình.
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng.

-- 1) Cột khối lớp cho học sinh (3 hoặc 4; để trống = giáo viên chưa chọn)
alter table public.students add column if not exists grade int;
alter table public.students drop constraint if exists students_grade_check;
alter table public.students add constraint students_grade_check check (grade is null or grade in (3, 4));

-- 2) Khối lớp của học sinh đang đăng nhập
create or replace function public.my_grade() returns int
language sql stable security definer set search_path = public as $$
  select s.grade from public.student_devices d join public.students s on s.id = d.student_id
  where d.auth_uid = auth.uid()
$$;

-- 3) Đăng nhập bằng mã: trả thêm khối lớp
create or replace function public.student_login(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select st.id, st.name, st.grade, c.name as class_name into s
    from public.students st join public.classes c on c.id = st.class_id
    where upper(st.code) = upper(trim(p_code)) and st.active;
  if not found then raise exception 'invalid_code'; end if;
  insert into public.student_devices(auth_uid, student_id) values (auth.uid(), s.id)
    on conflict (auth_uid) do update set student_id = excluded.student_id, created_at = now();
  return json_build_object('id', s.id, 'name', s.name, 'grade', s.grade, 'class_name', s.class_name);
end $$;

-- 4) Thêm học sinh kèm khối lớp
drop function if exists public.add_students(uuid, text[]);
create or replace function public.add_students(p_class uuid, p_names text[], p_grade int default null) returns setof public.students
language plpgsql security definer set search_path = public as $$
declare n text; c text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if not exists(select 1 from public.classes where id = p_class and teacher_id = auth.uid()) then
    raise exception 'not_your_class';
  end if;
  if p_grade is not null and p_grade not in (3, 4) then raise exception 'bad_grade'; end if;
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

grant execute on function public.my_grade(), public.student_login(text), public.add_students(uuid, text[], int) to authenticated;

-- 5) Chặn ở cơ sở dữ liệu: học sinh chỉ lưu được bài làm thuộc khối của mình
drop policy if exists attempts_insert_self on public.attempts;
create policy attempts_insert_self on public.attempts for insert
  with check (student_id = public.my_student_id() and teacher_score is null
              and (public.my_grade() is null or grade = public.my_grade()));

-- 6) Ghi âm cũng chỉ lưu được vào thư mục của khối mình (đường dẫn: <mã HS>/<khối>-<unit>/...)
drop policy if exists rec_insert_self on storage.objects;
create policy rec_insert_self on storage.objects for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = public.my_student_id()::text
              and (public.my_grade() is null or split_part((storage.foldername(name))[2], '-', 1) = public.my_grade()::text));
