export type Lang = 'vi' | 'en';
type Pair = [string, string];
const W = {
  title: ['Va Chạm Thiên Hà', 'Colliding Galaxies'], lang: ['Switch to English', 'Chuyển sang tiếng Việt'], space: ['Hai thiên hà. Kéo để xoay, lăn chuột để lại gần.', 'Two galaxies. Drag to turn, scroll to come closer.'],
  lede: ['Mỗi chấm sáng là một ngôi sao, được tính riêng ngay trên máy bạn. Cho hai thiên hà lao vào nhau, rồi tua ngược để chúng lành lại.', 'Every point of light is a star, worked out one by one on your own machine. Let two galaxies crash, then run time backwards and watch them heal.'],
  watch: ['Cho chúng va vào nhau', 'Let them collide'], stand: ['Đứng trên một hành tinh', 'Stand on a planet'], tint: ['Sao nào của ai', 'Whose star is whose'],
  'f.time': ['Thời gian', 'Time'], 'f.gap': ['Hai tâm cách nhau', 'Between the centres'], 'f.stars': ['Số sao đang tính', 'Stars worked out'], 'f.hits': ['Số sao đâm trúng nhau', 'Stars that hit each other'],
  myr: ['{n} triệu năm', '{n} million years'], gyr: ['{n} tỷ năm', '{n} billion years'], kly: ['{n} nghìn năm ánh sáng', '{n} thousand light years'], one: ['đã nhập làm một', 'now a single galaxy'],
  play: ['Chạy tiếp', 'Play'], pause: ['Tạm dừng', 'Pause'], back: ['Tua ngược thời gian', 'Run time backwards'], rate: ['Tốc độ {n}', 'Speed {n}'], time: ['Thời gian', 'Time'], scenes: ['Chọn cuộc va chạm', 'Choose an encounter'],
  'm.0': ['Chạm lần đầu', 'First pass'], 'm.1': ['Lần hai', 'Second'], 'm.2': ['Lần ba', 'Third'], 'm.end': ['Hợp nhất', 'Merged'],
  'n.home': ['Ngân Hà và Tiên Nữ', 'Milky Way and Andromeda'], 'a.home': ['Tiên Nữ đang tiến về phía ta với tốc độ 110 km mỗi giây. Một nghiên cứu năm 2025 cho rằng khả năng hai bên hợp nhất trong 10 tỷ năm tới chỉ khoảng một nửa. Đây là cái nửa có va chạm.', 'Andromeda is coming our way at 110 km a second. A 2025 study puts the odds of a merger within 10 billion years at about one in two. This is the half where it happens.'],
  'n.antennae': ['Râu Ăng-ten', 'The Antennae'], 'a.antennae': ['Hai thiên hà bằng nhau, quay cùng chiều với đường bay. Lực thủy triều kéo sao ra thành hai chiếc râu dài, giống cặp NGC 4038 và 4039 ngoài đời.', 'Two equal galaxies, both turning the way they fly past. Tides draw their stars out into two long feelers, like the real NGC 4038 and 4039.'],
  'n.whirlpool': ['Xoáy Nước', 'The Whirlpool'], 'a.whirlpool': ['Một thiên hà nhỏ lướt qua và khuấy lên hai cánh tay xoắn ở thiên hà lớn. Đây là một cách giải thích hình dáng của M51.', 'A small galaxy slips past and stirs up two spiral arms in the big one. It is one way to explain the shape of M51.'],
  'n.cartwheel': ['Bánh Xe', 'The Cartwheel'], 'a.cartwheel': ['Kẻ xâm nhập lao xuyên qua giữa đĩa. Một vòng sao lan ra ngoài như sóng khi ném sỏi xuống ao.', 'The intruder dives straight through the middle. A ring of stars spreads outward, like a pond after a pebble.'],
  'n.own': ['Tự dựng', 'Build your own'], 'a.own': ['Chỉnh các thanh trượt, mô phỏng sẽ chạy lại từ đầu.', 'Move the sliders and it starts again from the beginning.'],
  'a.inside': ['Bạn đang đứng trên một hành tinh cách tâm {n} nghìn năm ánh sáng, nhìn về thiên hà kia. Kéo để nhìn quanh.', 'You are on a planet {n} thousand light years from the centre, looking toward the other galaxy. Drag to look around.'],
  build: ['Tự dựng va chạm', 'Build a collision'], 'b.mass': ['Khối lượng kẻ xâm nhập', 'Intruder’s mass'], 'b.across': ['Bay lệch tâm', 'Off centre'], 'b.toward': ['Tốc độ lao vào', 'Falling speed'], 'b.lift': ['Lao từ trên xuống', 'Coming from above'], 'b.tiltA': ['Độ nghiêng đĩa 1', 'Tilt of disc 1'], 'b.tiltB': ['Độ nghiêng đĩa 2', 'Tilt of disc 2'],
  'spin.1': ['Đĩa {k}: quay xuôi', 'Disc {k}: turning along'], 'spin.-1': ['Đĩa {k}: quay ngược', 'Disc {k}: turning against'], dice: ['Ngẫu nhiên', 'Surprise me'], share: ['Chép liên kết', 'Copy link'], copied: ['Đã chép', 'Copied'],
  fail: ['Trình duyệt này chưa bật được WebGL 2 nên không chạy được mô phỏng. Bạn thử bản mới của Chrome, Edge, Firefox hoặc Safari nhé.', 'WebGL 2 is not available in this browser, so the simulation cannot run. Please try a recent Chrome, Edge, Firefox or Safari.'],
} satisfies Record<string, Pair>;
export type Key = keyof typeof W;
let lang: Lang = 'en';
try { const l = localStorage.getItem('lang'); if (l === 'vi') lang = l; } catch { /* storage can be blocked */ }
export const current = () => lang;
/** the big title, in its two colours */
export const heading = () => (lang === 'vi' ? ['Va Chạm', 'Thiên Hà'] : ['Colliding', 'Galaxies']);
export function setLang(l: Lang) { lang = l; try { localStorage.setItem('lang', l); } catch { /* fine */ } }
export const t = (k: Key, v: Record<string, string | number> = {}) => (W[k] as Pair)[lang === 'vi' ? 0 : 1].replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? ''));
export const num = (v: number, d = 0) => v.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
