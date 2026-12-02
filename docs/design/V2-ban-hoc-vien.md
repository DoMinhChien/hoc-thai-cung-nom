# V2 — Làm lại app y hệt bản của học viên ("Ôn tiếng Thái – Chuyên sâu 1 và 2")

> Owner chốt **2026-11-29: phương án B — làm lại y hệt bản học viên** (giao diện, cách tổ chức, trò chơi, hành vi **và cả dữ liệu**). Nội dung TC.3/TC.4 hiện có **không** dùng cho V2 (owner chọn "y hệt").
> Plan §0.19 · ROADMAP **M14**. Spec này do Claude Desktop viết sau khi đọc toàn bộ bản học viên; **chi tiết từng màn / từng trò lấy thẳng từ mã nguồn**.

## 0. Mã nguồn tham chiếu (nguồn sự thật)

- `sources/ban-hoc-vien/index.html` — 1 file HTML ~1,18 MB / 3.533 dòng (artifact claude.ai `ce1ff63c-…`, phiên bản `1795877221-d6f9`, lấy 2026-11-29). **Gitignored** (`sources/`) vì có nội dung giáo trình — không commit, không dán vào PR.
- Khi spec này và mã nguồn khác nhau → **làm theo mã nguồn**. Spec chỉ là bản đồ + các chỗ phải thay vì app mình không chạy trong claude.ai.
- Mục tiêu "y hệt": cùng màn hình, chữ, màu, icon/emoji, linh vật, thứ tự, luật chấm, tiêu chí "đã thuộc", âm thanh, hiệu ứng. Đo bằng **ảnh chụp đặt cạnh nhau** (bản gốc mở bằng `file://` trong Playwright — ảnh/audio `/_blob/` sẽ trống, phần còn lại phải khớp).

## 1. Kiến trúc V2

- App mới **`apps/web2`** (Vite + TypeScript strict, không React — ADR-05; pnpm workspace) — **không sửa đè `apps/web`**: production CAT vẫn chạy V1 tới khi owner chốt phát hành (M14.9). CI build + preview cả 2; production đổi sang V2 bằng 1 cấu hình khi owner duyệt.
- Có thể port cấu trúc 1 file sang các module (router theo `location.hash` y như gốc: `#home`, `#chuyen-sau-1`, `#b1-dich`, …) — **giữ nguyên URL hash** để hành vi giống hệt.
- Dữ liệu: script `scripts/v2/extract.ts` đọc `sources/ban-hoc-vien/index.html`, rút các hằng dữ liệu (§3) ra `content-v2/*.json` + kiểm tra schema (Zod). **Owner duyệt việc commit `content-v2/`** (repo đang public — cùng mức với `content/` hiện tại).
- Lưu tiến độ: cấu trúc `S` y như gốc (`{w,s,best,at,…}`, `knownW`/`knownS`, SRS loại từ `S.clr`…) — lưu IndexedDB/localStorage trên máy; nút **Nhập dữ liệu từ bản cũ** đọc JSON key `thai-a2-jai-khi-v1` (người học chuyển từ bản claude.ai sang).
- Giữ hạ tầng hiện có: PWA offline, Azure SWA, CI, Playwright, axe, responsive iPhone/iPad.

## 2. Bản đồ màn hình (route → hàm trong gốc)

| Route | Hàm | Nội dung |
|---|---|---|
| `#home` | `vHome` | Logo rùa + "Ôn tiếng Thái" + băng ngày tiếng Thái (`dateBanner`, bấm nghe); dòng ghi công; 3 thẻ **Khóa học** (Chuyên sâu 1, Chuyên sâu 2, Luyện nghe); câu động viên (`motdCard`); **Luyện thêm** 8 ô; băng **Thế giới tiếng Thái**; **Của tôi** (Kho từ, Săn câu, Cài đặt). Popup lần đầu `onboard` (3 bước, hướng dẫn cài giọng Thái theo máy), `motdPopup`, `qzMaybe` (kiểm tra bất chợt) |
| `#chuyen-sau-1` / `#chuyen-sau-2` | `vCourse` | Danh sách bài (thẻ màu `PAL`, số bài, tên Việt + Thái, tiến độ từ) + "Ôn trộn cả khóa" |
| `#<bài>` · `-tom-tat` · `-video` · `-dich` · `-mix` · `-cap` | `lessonHead` + `vTuVung` / `vSum`/`vTomTat`/`vLtMap` / `vLessonVideo` / `vDichCau` / `vMix` / `vLtPairs` | Tab bài học; 2 thước "Từ đã thuộc", "Câu dịch đã thuộc"; chọn bộ từ (Tất cả / Chưa thuộc / ⭐ Từ khó / theo nhóm) + **trò theo kỹ năng** `SKC` (🎧 Nghe · 🗣️ Nói · 📖 Đọc · ✍️ Viết) |
| `#luyen-nghe` | `vListen` | Bài nghe audio/video của cô (`LISTEN`), lời thoại chạy theo thời gian (`t`,`e`,`sg`), từ mới, ví dụ, trò nghe |
| `#cum-tu` `#thong-dung` `#trai-nghia` `#gia-dinh-tu` `#tra-tu` `#dia-diem` `#do-meo` | lesson `PHR` / `TOPL` / `vPairs` / `vFamily` / `vSearch` / `vPlaces` / `vRiddle` | Luyện thêm |
| `#kho-tu` `#san-cau` | `vMyWords` / `vHunt` | Của tôi |
| `#the-gioi` + `#su-that` `#hanh-trinh` `#chang-*` `#pha-an` `#vao-bep` `#mon-*` `#yoga` `#phat-phap` `#phien-dich` `#tim-loi` `#truyen` | `vWorld` `vFacts` `vTrip` `vStation` `vCase` `vCookList` `vRecipe` `vYoga` `vDhamma` `vCP` `vErr` `vStory` | Thế giới tiếng Thái |
| `#hoi-thoai-ai` | `vChat` | Hội thoại AI (xem §4) |
| `#on-tap` | `vReview` | Ôn hôm nay |
| `#quan-ly` | `vAdmin` | Quản lý quyền theo khóa (xem §4) |

Thành phần chung: `#game` (thanh trên ✕ · tiêu đề · HUD · 🔀 · 🔊), `#stage`, `#gside` (đổi trò), `#gpager`, `#fab` 🔍, toast, confetti, `burst` +1, mùa lễ (`SEASONS`, hiện tắt), giao diện sáng/tối/theo máy, tốc độ trò chơi (`S.pace`).

## 3. Dữ liệu cần rút (hằng trong gốc)

`CS1` (12 bài) · `CS2` (bài ngữ pháp) · `JK_WORDS`/`JK_GROUPS`/`JK_SENTS`/`NEAR`/`ANT` (ใจ & ขี้ + tranh) · `LT`/`LTSP`/`CLEMO`/`CLTIPS`/… (Loại từ) · `PHRD` (cụm từ) · `LISTEN` (bài nghe) · `VIDS` (video truyện) · `FREQ` (từ thông dụng) · `RR`, `TRIPD`, `COOKD`, `PLACES`, `RIDDLES`, `FAMROOTS`, `ANTS`, `SYNS`, `SCEN`, `FACTS`, `ERRS`, `STORE`, `YW`… (Thế giới) · `MOTD`, `TDAY`, `TMON`, `SUMS`, `TIPS`, `MORPH`, `KB` (bàn phím) · âm `CLIP.ok/no` (mp3 base64) · linh vật `MASC` (SVG).

## 4. Chỗ phải thay (gốc dùng `window.claude.use(...)` — chỉ có trong claude.ai)

| Gốc | Làm gì trong V2 |
|---|---|
| `claude.use("tts")` giọng Claude | Không có. Dùng Web Speech (`bsay`, xếp hạng giọng ⭐) y như nhánh dự phòng của gốc; ẩn mục "Giọng Claude". (Sau: Azure TTS — S13) |
| `claude.use("dictation")` (nói → chữ) | Web Speech Recognition `th-TH` (đã có hook ở M12.9); không hỗ trợ → ẩn nút 🎤 như gốc |
| `claude.use("db")` + `"user"` (đồng bộ máy, `isOwner`) | Phase 1: lưu trên máy + Xuất/Nhập JSON. Đồng bộ đa máy = Firebase (đã có đăng nhập Google) + DB → **cần owner quyết** (ADR-03, M14.8) |
| `claude.use("sample")` (AI: hội thoại AI, tra từ tự điền, chấm) | Cần backend gọi Claude API (key không để trong app) → **M14.8, owner quyết** (ADR-01). Trước đó: mục Hội thoại AI hiện "Sắp có", tra từ chỉ trong dữ liệu sẵn có |
| `claude.use("assets")` (tải file lên) | Không làm (chỉ dùng cho người soạn). Tài nguyên tĩnh đặt ở `apps/web2/public/v2/` |
| `vAdmin` / `ACL` (khóa học theo người) | Bỏ ở V2 Phase 1 (mọi khóa mở). Nếu owner cần: M14.8 trên Firebase |

## 5. Tài nguyên (68 file `/_blob/` trong gốc — agent **không** tải được)

- **16 ảnh**: 10 tranh ใจ/ขี้ (`IMG`, theo số trang) + 2 ảnh nhỏ + 4 sơ đồ Loại từ (`LTSP`) + rùa linh vật (`TURTLE`). Tranh/sơ đồ là trang PDF của cô → agent render lại từ `sources/9.…ใจ…pdf`, `10.…ขี้…pdf`, `3. LOẠI TỪ…pdf` theo đúng khung cắt trong dữ liệu; rùa → **owner xin file từ học viên**.
- **52 video/audio**: bài nghe "chuyên sâu 2" của cô (`LISTEN[].drive` có link Google Drive) + 6 video truyện lớn (11–19 MB, `VIDS`). → **owner tải về `sources/ban-hoc-vien/media/`** (tên file theo `LISTEN[].file`), xin cô đồng ý dùng; video truyện xin học viên. Chưa có file → bài đó hiện "Đang cập nhật" (gốc có `audFallback`).

## 6. Kiểm thử "y hệt"

- Playwright mở gốc (`file://…/sources/ban-hoc-vien/index.html`, chặn mạng `claude`) và V2 cùng route, cùng viewport (iPhone 15, desktop 1280) → ảnh đặt cạnh nhau trong báo cáo `docs/v2-parity/` (không commit ảnh có nội dung giáo trình nếu owner không cho).
- Mỗi trò: test luật chấm (đúng/sai, điểm, sao, thời gian theo `TMUL`), tiêu chí `knownW` (đúng 3 liên tiếp, ≥ 2 ngày, ≥ 1 lần trò tự nhớ `RECALLG`).
- axe, responsive, PWA offline như V1.
