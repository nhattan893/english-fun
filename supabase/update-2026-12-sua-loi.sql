-- CẬP NHẬT 12/2026 (sửa lỗi sau rà soát): giới hạn số lần nhập sai mã học sinh.
-- Mỗi thiết bị (tài khoản ẩn danh) nhập sai quá 10 lần trong 1 giờ sẽ bị tạm khóa đăng nhập 1 giờ.
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng. Không xóa hay đổi dữ liệu nào.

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

grant execute on function public.student_login(text) to authenticated;
