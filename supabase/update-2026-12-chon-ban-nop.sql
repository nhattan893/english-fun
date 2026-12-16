-- CẬP NHẬT 12/2026: bé nghe lại giọng mình, nói lại nhiều lần, rồi chọn bản ưng nhất để nộp cho thầy cô.
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại cũng không hỏng. Không xóa hay đổi dữ liệu cũ nào.
--
--  * Mọi lần nói vẫn được lưu như cũ (dùng cho nghiên cứu: thấy bé tiến bộ qua từng lần sửa).
--  * Cột mới attempts.chosen: true = bản bé chọn nộp cho câu đó. Mỗi câu (cùng học sinh, lớp, unit, hoạt động, số câu)
--    chỉ có một bản được chọn. Câu chưa có bản nào được chọn thì Bảng GV coi bản mới nhất là bản nộp.
--  * Học sinh không được sửa bảng attempts trực tiếp; chỉ đánh dấu được bản nộp qua hàm choose_attempt,
--    và chỉ cho lượt nói của chính mình.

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

notify pgrst, 'reload schema';
