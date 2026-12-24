# ClipToMp3 — Open-Source Video to MP3 Studio

**ClipToMp3** là ứng dụng web mã nguồn mở giúp tách, cắt và tinh chỉnh âm thanh chất lượng phòng thu từ video trực tiếp trên trình duyệt bằng **FFmpeg WebAssembly**.

- **100% xử lý tại máy (Client-side):** File video không bao giờ bị tải lên máy chủ.
- **Nhanh & Riêng tư:** Hỗ trợ WebAssembly đa luồng (`SharedArrayBuffer` + COOP/COEP) và tự động chuyển sang đơn luồng khi trình duyệt không hỗ trợ.
- **Website dự kiến:** [`https://mp3.davintek.com`](https://mp3.davintek.com)
- **Giấy phép mã nguồn:** [MIT License](./LICENSE)

---

## Tính năng nổi bật (100% Miễn phí & Mở khóa hoàn toàn)

- **Bước 1 — Nhập file không giới hạn, Chuyển đổi hàng loạt & Tải `.ZIP`:**
  - Kéo thả không giới hạn video `.mp4`, `.mov`, `.mkv`, `.webm`, `.avi`; tự động đọc thời lượng; thông báo tải lên thành công; cảnh báo mềm trên di động với file > 200 MB.
  - **Chuyển đổi hàng loạt** tuần tự an toàn RAM và **tải tất cả dưới dạng `.ZIP`** bằng `fflate` (MIT).
- **Bước 2 — Studio tinh chỉnh chuyên sâu:**
  - Cắt sóng âm trực quan bằng **WaveSurfer.js + Regions Plugin** (đồng bộ 2 chiều điểm cắt `Start` / `End` và nghe thử đúng đoạn cắt).
  - Hỗ trợ đầy đủ **MP3 128kbps / 192kbps / 320kbps** và **WAV Lossless (PCM 16-bit)**.
  - Điều chỉnh **Gain (50%–200%)**, **Fade In / Fade Out (1.5s)**, **Chuẩn hóa âm lượng -14 LUFS** (`loudnorm`), và **Lọc tạp âm DSP** (`highpass` + `afftdn`) kèm nghe thử 5 giây Trước/Sau trực tiếp trên chính file của bạn.
- **Bước 3 — Đóng gói ID3 Tag & Xuất file:**
  - Chỉnh sửa `Title`, `Artist`, `Album` và gắn ảnh bìa vuông 1:1 (`APIC`) trực tiếp vào file MP3 bằng `browser-id3-writer`.
  - Hiển thị tiến trình thực tế (`0% → 100%`), thống kê dung lượng và tự động dọn sạch RAM WASM (`ffmpeg.deleteFile`) + `URL.revokeObjectURL`.
- **Landing Page, Programmatic SEO & PWA:**
  - Trang chủ tích hợp Studio + Landing Page hoàn chỉnh, `sitemap.xml`, `robots.txt` cấu hình sẵn cho `https://mp3.davintek.com`.
  - 12 trang landing page ngách tĩnh (SSG) như `/mp4-to-mp3`, `/mov-to-mp3`, `/mkv-to-mp3`, `/tach-nhac-tu-video`, `/cat-nhac-tu-video`,...
  - Hỗ trợ cài đặt PWA (`manifest.json`), **Zero-Backend** (không cần database hay biến môi trường).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Audio Core:** `@ffmpeg/ffmpeg`, `@ffmpeg/util` (tải `@ffmpeg/core-mt` / `@ffmpeg/core` qua CDN `unpkg` / `jsDelivr`)
- **Waveform:** `wavesurfer.js` (kèm Regions plugin)
- **Metadata:** `browser-id3-writer`
- **State & UI:** Zustand, Lucide React

---

## Cài đặt & Chạy cục bộ

Yêu cầu: **Node.js >= 20** và **npm >= 10**.

```bash
git clone https://github.com/hmnhutdev/clip-to-mp3.git
cd clip-to-mp3
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

> **Lưu ý về WebAssembly đa luồng:** Trình duyệt yêu cầu kết nối an toàn (`https://` hoặc `http://localhost`) kèm 2 HTTP headers đã cấu hình sẵn trong `next.config.mjs`:
> - `Cross-Origin-Opener-Policy: same-origin`
> - `Cross-Origin-Embedder-Policy: credentialless`

### Build production

```bash
npm run build
npm run start
```

### Triển khai lên subdomain `mp3.davintek.com`

- Khuyến nghị deploy trên **Vercel** hoặc **Cloudflare Pages** (hỗ trợ Next.js App Router và tự động cấp HTTPS cho `mp3.davintek.com`).
- Trỏ bản ghi DNS `CNAME` của `mp3` về nhà cung cấp hosting.
- Đảm bảo reverse proxy / CDN (nếu có) **không ghi đè** 2 header `COOP` và `COEP` từ `next.config.mjs`.

---

## Pháp lý & Giấy phép (Legal & Licensing)

### 1. Giấy phép mã nguồn ClipToMp3
Toàn bộ mã nguồn do **ClipToMp3** phát triển trong repository này được phát hành theo giấy phép **[MIT License](./LICENSE)**.

### 2. Giấy phép các thư viện bên thứ ba
Repository này **không** đóng gói trực tiếp file nhị phân `.wasm` của FFmpeg; lõi WebAssembly được trình duyệt tải động từ CDN công khai khi chạy. Khi triển khai và phân phối ứng dụng, cần tuân thủ giấy phép của các thành phần bên thứ ba sau:

| Thành phần | Giấy phép | Ghi chú tuân thủ |
| --- | --- | --- |
| `@ffmpeg/core` & `@ffmpeg/core-mt` (tải runtime qua CDN) | **GPL-2.0-or-later** | Chứa FFmpeg biên dịch cùng các codec GPL và `libmp3lame`. Việc công khai toàn bộ mã nguồn dự án này trên GitHub đảm bảo tương thích với nghĩa vụ copyleft của GPL. Nguồn gốc: [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) & [FFmpeg](https://ffmpeg.org/). |
| `@ffmpeg/ffmpeg`, `@ffmpeg/util` | **MIT** | Wrapper giao tiếp Web Worker. |
| `wavesurfer.js` | **BSD-3-Clause** | Giữ nguyên thông báo bản quyền khi phân phối. |
| `browser-id3-writer` | **MIT** | Ghi thẻ ID3v2.3 (`TIT2`, `TPE1`, `TALB`, `APIC`). |
| `fflate` | **MIT** | Nén tệp `.ZIP` hàng loạt hoàn toàn trên trình duyệt. |
| `next`, `react`, `zustand`, `tailwindcss` | **MIT** | Framework & state management. |
| `lucide-react` | **ISC** | Bộ biểu tượng (tương thích MIT). |

### 3. Bằng sáng chế, Nhãn hiệu & Quyền riêng tư
- **Định dạng MP3:** Toàn bộ bằng sáng chế liên quan đến MP3 đã hết hạn trên toàn cầu từ năm 2017, không phát sinh phí bản quyền (royalty-free).
- **Nhãn hiệu bên thứ ba:** Các tên gọi như *iPhone*, *QuickTime*, *Zoom*, *Podcast*... (nếu xuất hiện trong mô tả tính năng hoặc trang SEO) thuộc sở hữu của các chủ thể tương ứng và chỉ được dùng với mục đích mô tả khả năng tương thích định dạng tệp.
- **Quyền riêng tư & Bản quyền nội dung:** Ứng dụng xử lý 100% tệp trên thiết bị người dùng, không lưu trữ tệp lên máy chủ. Người dùng chịu hoàn toàn trách nhiệm đảm bảo mình có quyền hợp pháp đối với nội dung video/âm thanh khi chuyển đổi.
