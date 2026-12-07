// THẾ GIỚI HỌC TẬP: mỗi lớp là một thế giới, mỗi unit là một điểm dừng trên bản đồ.
// Học xong điểm này (đạt từ 2 sao) thì đường tới điểm sau mở ra.
// Bản mẫu 12/2026: Lớp 3 "Thị trấn Nắng Mai". Các lớp khác vẫn hiện danh sách unit như cũ.
//
// Mỗi thế giới:
//   name, en: tên thế giới; zones: các khu trên bản đồ { from, to: unit đầu và cuối, name, icon, ground: màu nền, decor: cây cối trang trí }
//   stops: { số unit: { place: tên địa điểm, icon: hình (emoji, hiện bằng hình 3D), say: một câu giới thiệu } }

export const WORLDS = {
  3: {
    name: 'Thị trấn Nắng Mai', en: 'Sunny Town',
    intro: 'Em vừa chuyển đến Thị trấn Nắng Mai. Hãy đi khắp thị trấn, làm quen bạn mới và học tiếng Anh ở mỗi nơi em đến nhé!',
    zones: [
      { from: 1,  to: 5,  name: 'Khu phố Làm Quen', icon: '🚌', ground: '#E4F6D6', decor: ['🌳', '🌷', '🌻', '🌳'] },
      { from: 6,  to: 10, name: 'Khu Trường Học',   icon: '🏫', ground: '#E2F0FF', decor: ['🌲', '🌸', '🎈', '🌳'] },
      { from: 11, to: 15, name: 'Khu Nhà Em',       icon: '🏡', ground: '#FFF0DD', decor: ['🌳', '🪴', '🌼', '🌷'] },
      { from: 16, to: 20, name: 'Khu Vui Chơi',     icon: '🎡', ground: '#F1E8FF', decor: ['🎈', '🌲', '🌻', '🦆'] },
    ],
    stops: {
      1:  { place: 'Bến xe buýt',          icon: '🚏', say: 'Em xuống xe và chào mọi người.' },
      2:  { place: 'Thư viện thị trấn',    icon: '📚', say: 'Em làm thẻ thư viện: nói tên và tuổi của em.' },
      3:  { place: 'Đài phun nước',        icon: '⛲', say: 'Em gặp các bạn mới ở quảng trường.' },
      4:  { place: 'Trạm y tế',            icon: '🏥', say: 'Bác sĩ khám sức khỏe: mắt, tai, tay...' },
      5:  { place: 'Câu lạc bộ sở thích',  icon: '🎭', say: 'Em kể sở thích: hát, múa, vẽ...' },
      6:  { place: 'Cổng trường',          icon: '🏫', say: 'Em đi thăm ngôi trường mới.' },
      7:  { place: 'Lớp học 3A',           icon: '🧑‍🏫', say: 'Cô giáo dặn: mở sách, đứng lên, ngồi xuống.' },
      8:  { place: 'Hiệu sách',            icon: '🏪', say: 'Em mua bút, thước, cặp sách.' },
      9:  { place: 'Xưởng vẽ',             icon: '🎨', say: 'Em tô màu: đỏ, vàng, xanh...' },
      10: { place: 'Sân trường',           icon: '🛝', say: 'Giờ ra chơi: em chơi gì với bạn?' },
      11: { place: 'Nhà của Lucy',         icon: '🏡', say: 'Lucy khoe ảnh gia đình bạn ấy.' },
      12: { place: 'Phố nghề nghiệp',      icon: '🚒', say: 'Em gặp bác sĩ, lái xe, đầu bếp...' },
      13: { place: 'Ngôi nhà mới',         icon: '🏠', say: 'Em xem phòng khách, phòng bếp...' },
      14: { place: 'Phòng ngủ của Mai',    icon: '🛏️', say: 'Giường, bàn học, cửa sổ ở đâu?' },
      15: { place: 'Quán ăn gia đình',     icon: '🍽️', say: 'Em gọi món: cá, thịt, sữa...' },
      16: { place: 'Cửa hàng thú cưng',    icon: '🐶', say: 'Em ngắm chó, mèo, thỏ, vẹt.' },
      17: { place: 'Cửa hàng đồ chơi',     icon: '🧸', say: 'Em chọn ô tô, diều, gấu bông.' },
      18: { place: 'Khu vui chơi',         icon: '🎡', say: 'Mọi người đang làm gì?' },
      19: { place: 'Công viên bờ hồ',      icon: '🪁', say: 'Em đạp xe, thả diều ngoài trời.' },
      20: { place: 'Sở thú',               icon: '🦁', say: 'Điểm cuối: thăm hổ, voi, khỉ!' },
    },
  },
};

export const getWorld = grade => WORLDS[grade] || null;
