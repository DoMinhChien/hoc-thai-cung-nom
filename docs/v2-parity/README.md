# So ảnh V2 ↔ bản học viên

`pnpm --filter @nom/web2 parity` (cần `sources/ban-hoc-vien/index.html` — chỉ có trên máy owner): mở bản gốc bằng `file://` và V2 cùng viewport (desktop 1280, iPhone 15), chụp cùng phần tử, tính % điểm ảnh khác → `docs/v2-parity/report.html` + ảnh `desktop-1280/`, `iphone15/`.

Ảnh và báo cáo **không commit** (có thể chứa nội dung giáo trình — spec V2 §6). Mỗi đợt M14.x thêm màn vào `apps/web2/e2e/parity.spec.ts`.
