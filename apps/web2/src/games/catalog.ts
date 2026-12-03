/**
 * Danh mục trò từ vựng `VGAMES` của bản học viên — **chỉ phần mô tả** (id, tên, icon, màu, điều
 * kiện). Hàm chơi (`f`) gắn ở M14.2–M14.3. Giữ đúng thứ tự gốc, rồi áp như gốc: thêm `ltree`,
 * `lodd` lên đầu và bỏ các trò trong `DROPV`.
 */
import { D } from '../data';
import { L, hasPics } from '../lib/lesson';

export interface GameMeta {
  id: string;
  n: string;
  d: string;
  i: string;
  c: string;
  /** Trò loại từ (chỉ hiện ở bài Loại từ). */
  lt?: 1;
  need?: () => boolean;
}

const les = () => L.LES;

const VGAMES0: GameMeta[] = [
  { id: 'lmap', lt: 1, n: 'Sơ đồ bí ẩn', d: 'Đoán loại từ ở giữa sơ đồ', i: '🗺️', c: '#00A3A3' },
  { id: 'lpick', lt: 1, n: 'Chọn loại từ', d: 'Đồ vật này đếm bằng gì', i: '🎯', c: '#E8505B' },
  { id: 'lcount', lt: 1, n: 'Đếm đồ vật', d: 'Danh từ + số + loại từ', i: '🔢', c: '#2F80ED' },
  { id: 'lbasket', lt: 1, n: 'Giỏ loại từ', d: 'Thả đồ vật vào đúng giỏ', i: '🧺', c: '#1E6B52' },
  {
    id: 'lmulti',
    lt: 1,
    n: 'Một loại từ, nhiều đồ vật',
    d: 'Chọn tất cả đồ vật đúng',
    i: '🌸',
    c: '#EB5E9B',
  },
  {
    id: 'lall',
    lt: 1,
    n: 'Một từ nhiều loại từ',
    d: 'Chọn đủ mọi loại từ đúng',
    i: '🧩',
    c: '#9B51E0',
  },
  {
    id: 'lwand',
    lt: 1,
    n: 'Đũa thần',
    d: 'Đếm sai là đồ biến thành thứ khác',
    i: '🪄',
    c: '#5B3FA8',
  },
  { id: 'lshop', lt: 1, n: 'Gọi món, đi chợ', d: 'Điền loại từ vào câu', i: '🛒', c: '#E79A1D' },
  { id: 'ltf', lt: 1, n: 'Đếm đúng hay sai', d: 'Nhanh tay chọn', i: '✅', c: '#3BA55C' },
  { id: 'flash', n: 'Thẻ ghi nhớ', d: 'Lật thẻ, tự chấm', i: '🃏', c: '#2F80ED' },
  {
    id: 'scene',
    n: 'Tranh bí ẩn',
    d: 'Gắn từ vào đúng chỗ',
    i: '🖼️',
    c: '#00A3A3',
    need: () => !!les()?.img,
  },
  {
    id: 'num',
    n: 'Đọc số',
    d: 'Số này đọc thế nào',
    i: '🔢',
    c: '#C0392B',
    need: () => !!les()?.numgame,
  },
  {
    id: 'clock',
    n: 'Đọc giờ',
    d: 'Nhìn đồng hồ, chọn cách nói',
    i: '🕐',
    c: '#6D4C41',
    need: () => !!les()?.timegame,
  },
  { id: 'quiz', n: 'Đố vui', d: '4 lựa chọn, có giờ', i: '🎯', c: '#E8505B' },
  { id: 'listen', n: 'Nghe và chọn', d: 'Nghe đọc, chọn nghĩa', i: '🎧', c: '#0F8B8D' },
  {
    id: 'lspell',
    n: 'Nghe chọn cách viết đúng',
    d: 'Nghe đọc, chọn từ viết đúng chính tả',
    i: '👂',
    c: '#00897B',
  },
  {
    id: 'odd',
    n: 'Từ nào khác nhóm',
    d: 'Tìm từ lạc nhóm',
    i: '🧐',
    c: '#7B1FA2',
    need: () => !les()?.cls,
  },
  { id: 'whack', n: 'Đập chuột chũi', d: 'Đập đúng từ', i: '🔨', c: '#8B5E3C' },
  { id: 'balloon', n: 'Bắn bóng bay', d: 'Bắn bóng có từ đúng', i: '🎈', c: '#EB5E9B' },
  { id: 'rain', n: 'Hứng quà', d: 'Chạm hộp quà rơi đúng', i: '🎁', c: '#F2994A' },
  { id: 'match', n: 'Lật thẻ tìm cặp', d: 'Ghép từ với nghĩa', i: '🧠', c: '#9B51E0' },
  { id: 'link', n: 'Nối từ', d: 'Nối tiếng Thái với nghĩa', i: '🔗', c: '#3949AB' },
  { id: 'million', n: 'Ai là triệu phú', d: 'Leo 10 nấc tiền thưởng', i: '💰', c: '#5B3FA8' },
  { id: 'survive', n: 'Sinh tồn', d: 'Sai 3 lần là thua', i: '❤️', c: '#B83280' },
  { id: 'wheel', n: 'Vòng quay', d: 'Quay trúng từ nào, nói nghĩa', i: '🎡', c: '#E67E22' },
  { id: 'box', n: 'Mở hộp bí mật', d: 'Mỗi hộp một câu hỏi', i: '🎁', c: '#D94F5C' },
  {
    id: 'sort',
    n: 'Phân nhóm',
    d: 'Xếp từ vào đúng nhóm',
    i: '🗂️',
    c: '#1E6B52',
    need: () => !les()?.cls,
  },
  { id: 'tf', n: 'Đúng hay sai', d: 'Nhanh tay chọn', i: '✅', c: '#3BA55C' },
  { id: 'spell', n: 'Xếp chữ', d: 'Viết đúng, không sót chữ', i: '🔤', c: '#2D6CDF' },
  { id: 'hang', n: 'Đoán chữ', d: 'Đoán từng chữ trong từ', i: '🪢', c: '#2C7A7B' },
  { id: 'dict', n: 'Nghe viết', d: 'Nghe đọc, gõ lại từ', i: '✍️', c: '#455A64' },
  { id: 'bingo', n: 'Bingo nghe', d: 'Nghe gọi từ, đánh dấu ô', i: '🎱', c: '#C2185B' },
  { id: 'fish', n: 'Câu cá', d: 'Nghe rồi câu đúng con cá', i: '🎣', c: '#0277BD' },
  { id: 'wshadow', n: 'Nói theo', d: 'Nghe rồi nói to theo', i: '🦜', c: '#2E7D32' },
  {
    id: 'wquick',
    n: 'Hỏi nhanh đáp nhanh',
    d: 'Nhìn nghĩa, nói tiếng Thái',
    i: '⚡',
    c: '#EF6C00',
  },
  { id: 'gold', n: 'Đào vàng', d: 'Thả móc gắp cục vàng đúng', i: '⛏️', c: '#B8860B' },
  { id: 'frog', n: 'Ếch qua sông', d: 'Nhảy lên lá sen đúng', i: '🐸', c: '#388E3C' },
  { id: 'fread', n: 'Đọc nhanh', d: 'Từ chỉ hiện 1 giây', i: '👀', c: '#6A1B9A' },
  { id: 'trace', n: 'Gõ nhanh', d: 'Gõ từ trước khi rơi chạm đáy', i: '⌨️', c: '#37474F' },
  { id: 'miss', n: 'Điền chữ còn thiếu', d: 'Tìm chữ bị mất trong từ', i: '🔡', c: '#00838F' },
  {
    id: 'keys',
    n: 'Luyện bàn phím',
    d: 'Học vị trí từng chữ trên bàn phím',
    i: '⌨️',
    c: '#455A64',
  },
  {
    id: 'piclisten',
    n: 'Nghe chọn hình',
    d: 'Nghe từ, chạm vào hình đúng',
    i: '👂',
    c: '#C2185B',
    need: hasPics,
  },
  {
    id: 'picmatch',
    n: 'Ghép chữ với hình',
    d: 'Kéo từ vào đúng hình',
    i: '🖼️',
    c: '#00897B',
    need: hasPics,
  },
  {
    id: 'reveal',
    n: 'Lật hình đoán từ',
    d: 'Hình lộ dần, đoán sớm nhiều điểm',
    i: '🧩',
    c: '#5B3FA8',
    need: hasPics,
  },
  { id: 'wsearch', n: 'Tìm chữ', d: 'Tìm từ ẩn trong bảng chữ', i: '🔎', c: '#2E7D32' },
  { id: 'space', n: 'Bắn thiên thạch', d: 'Bắn đúng thiên thạch mang từ', i: '🚀', c: '#3B5BDB' },
  { id: 'store', n: 'Tiệm tạp hóa', d: 'Khách gọi hàng, đưa đúng món', i: '🏪', c: '#E8590C' },
  { id: 'bomb', n: 'Bom hẹn giờ', d: 'Trả lời trước khi bom nổ', i: '💣', c: '#C92A2A' },
  { id: 'pet', n: 'Nuôi gà con', d: 'Trả lời đúng để gà lớn lên', i: '🐣', c: '#F59F00' },
  {
    id: 'matchup',
    n: 'Ghép vào ô',
    d: 'Kéo từ vào cạnh nghĩa đúng, rồi nộp bài',
    i: '🧲',
    c: '#5F3DC4',
  },
];

/** `KEYSG` của gốc (Cài đặt → Luyện bàn phím) — lấy trước khi bỏ trò `DROPV`. */
export const KEYS_GAME = VGAMES0.find((g) => g.id === 'keys') ?? null;

export const VGAMES: GameMeta[] = (
  [
    {
      id: 'ltree',
      n: 'Đoán gốc cây',
      d: 'Nhìn cây đồ vật, đoán loại từ',
      i: '🌳',
      c: '#2F9E44',
      lt: 1,
    },
    { id: 'lodd', n: 'Cành lạc', d: 'Tìm đồ vật không cùng loại từ', i: '🍂', c: '#E8590C', lt: 1 },
    ...VGAMES0,
  ] as GameMeta[]
).filter((g) => !(D.DROPV ?? []).includes(g.id));
