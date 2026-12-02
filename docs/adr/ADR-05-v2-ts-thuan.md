# ADR-05 — V2 (`apps/web2`) viết TypeScript thuần, giữ `h()` của bản học viên, không React

- **Trạng thái:** Accepted — owner chọn 2026-12-01 (khi bắt đầu M14.0).
- **Bối cảnh:** Spec V2 §1 ghi `apps/web2` = Vite + React + TS. Bản học viên (nguồn sự thật) là 1 file JS thuần ~2.150 dòng: mọi màn và 69 trò dựng DOM bằng hàm `h(tag, attrs, ...kids)` + CSS 1.360 dòng theo class. Mục tiêu V2 là **y hệt** (DOM, class, hiệu ứng, luật chấm).
- **Quyết định:** Vite + **TypeScript strict, không React**. Port gần 1:1 từng hàm (`vHome`, `lessonHead`, các trò…) sang module TS, giữ `h()` (`apps/web2/src/lib/dom.ts`) và **CSS gốc chép nguyên văn** (`src/styles/goc.css`, sinh bởi `pnpm v2:extract --sync-css`; chỉnh riêng ở `v2.css`). Dữ liệu tách khỏi mã (`content-v2/`, schema Zod).
- **Hệ quả:** + nhanh, ít lệch hành vi / DOM so với gốc (so ảnh dễ khớp); + bundle nhỏ. − Không dùng lại component React / shadcn của V1 (V2 không cần: giao diện là của gốc). − Quy ước AGENTS §7 về shadcn/ui, Dexie, `vi.ts` áp cho V1; V2 theo cách của gốc (chuỗi trong mã như gốc, tiến độ `S` ở localStorage khoá gốc — spec V2 §1).
- **Thay đổi spec:** V2 §1 dòng "Vite + React + TypeScript strict" → "Vite + TypeScript strict (ADR-05)".
