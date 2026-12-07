-- CẬP NHẬT 12/2026 (lần 2): mở rộng khối lớp từ Lớp 3-4 thành Lớp 1 đến Lớp 5.
-- Chạy SAU file update-2026-12-khoi-lop.sql. Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng.
-- Không xóa hay đổi dữ liệu nào: chỉ nới điều kiện kiểm tra khối lớp.

-- 1) Khối của học sinh: 1, 2, 3, 4 hoặc 5 (để trống = giáo viên chưa chọn)
alter table public.students drop constraint if exists students_grade_check;
alter table public.students add constraint students_grade_check check (grade is null or grade between 1 and 5);

-- 2) Bài làm chỉ nhận khối 1 đến 5
alter table public.attempts drop constraint if exists attempts_grade_check;
alter table public.attempts add constraint attempts_grade_check check (grade between 1 and 5) not valid;

-- 3) Thêm học sinh kèm khối lớp (1-5)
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

grant execute on function public.add_students(uuid, text[], int) to authenticated;
-- Chặn lưu bài/ghi âm khác khối (attempts_insert_self, rec_insert_self) giữ nguyên: đã đúng cho mọi khối.
