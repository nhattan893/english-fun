// THẾ GIỚI HỌC TẬP: mỗi lớp là một thế giới, mỗi unit là một điểm dừng trên bản đồ.
// Học xong điểm này (đạt từ 2 sao) thì đường tới điểm sau mở ra.
// Lớp 3 "Thị trấn Nắng Mai", Lớp 4 "Thành phố Cầu Vồng". Lớp chưa có thế giới thì hiện danh sách unit.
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
  4: {
    name: 'Thành phố Cầu Vồng', en: 'Rainbow City',
    intro: 'Chào mừng em đến Thành phố Cầu Vồng! Ở đây có các bạn đến từ khắp nơi trên thế giới. Hãy đi khắp thành phố, kết bạn và học tiếng Anh ở mỗi nơi em đến nhé!',
    zones: [
      { from: 1,  to: 5,  name: 'Khu phố Bạn Bè',   icon: '🏘️', ground: '#E4F6D6', decor: ['🌳', '🌷', '🌻', '🌳'] },
      { from: 6,  to: 10, name: 'Khu Trường Học',   icon: '🏫', ground: '#E2F0FF', decor: ['🌲', '🌸', '🎈', '🌳'] },
      { from: 11, to: 15, name: 'Khu Nhà và Phố',   icon: '🏙️', ground: '#FFF0DD', decor: ['🌳', '🪴', '🌼', '🌷'] },
      { from: 16, to: 20, name: 'Khu Phiêu Lưu',    icon: '🏕️', ground: '#F1E8FF', decor: ['🌲', '🌻', '🦆', '🎈'] },
    ],
    stops: {
      1:  { place: 'Sân bay quốc tế',       icon: '✈️', say: 'Em gặp các bạn từ nhiều nước.' },
      2:  { place: 'Tháp đồng hồ',          icon: '🕰️', say: 'Mấy giờ rồi? Em dậy lúc mấy giờ?' },
      3:  { place: 'Nhà của Nam',           icon: '🏠', say: 'Hôm nay thứ mấy? Em làm gì mỗi ngày?' },
      4:  { place: 'Tiệc sinh nhật',        icon: '🎂', say: 'Sinh nhật của Mai: ăn gì, uống gì?' },
      5:  { place: 'Câu lạc bộ tài năng',   icon: '🎸', say: 'Em làm được gì? Bơi, đạp xe, chơi đàn...' },
      6:  { place: 'Trường Cầu Vồng',       icon: '🏫', say: 'Trường em có những gì?' },
      7:  { place: 'Bảng thời khóa biểu',   icon: '🗓️', say: 'Hôm nay em học môn gì?' },
      8:  { place: 'Phòng học yêu thích',   icon: '💻', say: 'Em thích môn gì? Vì sao?' },
      9:  { place: 'Sân vận động',          icon: '🏅', say: 'Ngày hội thể thao vào tháng mấy?' },
      10: { place: 'Bãi biển',              icon: '🏖️', say: 'Hè vừa rồi em ở đâu?' },
      11: { place: 'Phố nhộn nhịp',         icon: '🚦', say: 'Em sống ở đâu? Phố có ồn ào không?' },
      12: { place: 'Bệnh viện và nhà máy',  icon: '🏥', say: 'Mọi người làm nghề gì, ở đâu?' },
      13: { place: 'Studio chụp ảnh',       icon: '📸', say: 'Bạn ấy trông thế nào?' },
      14: { place: 'Nhà của Linh',          icon: '🧹', say: 'Em giúp việc nhà lúc nào?' },
      15: { place: 'Trung tâm thể thao',    icon: '🏟️', say: 'Cuối tuần cả nhà đi đâu?' },
      16: { place: 'Công viên nước',        icon: '🌦️', say: 'Thời tiết hôm qua thế nào?' },
      17: { place: 'Ngã tư thành phố',      icon: '🚸', say: 'Rẽ trái, rẽ phải, đi thẳng!' },
      18: { place: 'Trung tâm mua sắm',     icon: '🛍️', say: 'Cái váy này giá bao nhiêu?' },
      19: { place: 'Vườn thú hoang dã',     icon: '🦒', say: 'Vì sao em thích con vật này?' },
      20: { place: 'Trại hè',               icon: '🏕️', say: 'Điểm cuối: dựng lều, đốt lửa trại!' },
    },
  },
};

export const getWorld = grade => WORLDS[grade] || null;
