# PROJECT SPEC: ClipToMp3 — Open-Source Video to MP3 & WAV Studio

## 1. Thông tin chung & Tech Stack
- **Project / Repo:** `clip-to-mp3` (`https://github.com/hmnhutdev/clip-to-mp3`)
- **Production Domain:** `https://mp3.davintek.com`
- **License:** MIT License (mã nguồn ứng dụng); lõi runtime `@ffmpeg/core` / `@ffmpeg/core-mt` sử dụng giấy phép `GPL-2.0-or-later`.
- **Framework:** Next.js 15 (App Router, Static/SSG, Zero-Backend), React 19, TypeScript, Tailwind CSS, Lucide Icons.
- **State:** Zustand (`src/store/useStudioStore.ts`).
- **Audio Engine:** `@ffmpeg/ffmpeg` & `@ffmpeg/util` (100% Client-side, không có backend xử lý hay lưu trữ file).
- **WASM CDN:** Tải động `@ffmpeg/core-mt@0.12.10` / `@ffmpeg/core@0.12.10` (bản `dist/umd`) từ `unpkg.com` với dự phòng `cdn.jsdelivr.net`.
- **Waveform Trimmer:** `wavesurfer.js` kết hợp thanh kéo cắt `IN` / `OUT` kiểu Editor trực quan.
- **ID3 Tag & Batch ZIP:** `browser-id3-writer` (MIT) và `fflate` (MIT).

## 2. Design System
- **Phong cách:** Vintage Broadcast Audio Rack / Studio White & Anodized Silver Aluminum (tối giản, sắc nét, không dùng ảnh bitmap nặng).
- **Bảng màu:**
  - Chassis: `#F2F2EE` | Module nổi: `#FFFFFF` | Viền: `#D6D6D1`.
  - Màn hình kỹ thuật số (Oscilloscope / LED): `#141413` | Lưới: `#242422` | Chữ: `#FAF9F5` / `#FBBF24`.
  - Màu nhấn (Signal Orange): `#EA580C` | Hover `#C2410C` | Active `#9A3412`.
  - Chữ chính: `#111113` | Chữ phụ: `#3F3F46`.
- **Typography:** `Inter` cho tiêu đề/nội dung và `JetBrains Mono` cho thông số kỹ thuật.
- **Bố cục:** 1 màn hình không scroll trên desktop (`lg:h-dvh lg:overflow-hidden`) kèm tai gắn rack (rack ears); tự động chuyển 1 cột gọn gàng trên mobile (ẩn rack ears).

## 3. Tính năng & Quy tắc kỹ thuật
- **100% Miễn phí & Mở khóa hoàn toàn:**
  - Hàng đợi không giới hạn số lượng file, chuyển đổi hàng loạt tuần tự an toàn RAM và tải tất cả dạng `.ZIP`.
  - Xuất **MP3 128kbps / 192kbps / 320kbps** (gắn đầy đủ `TIT2`, `TPE1`, `TALB`, ảnh bìa `APIC` 1:1) và **WAV Lossless (PCM 16-bit)**.
  - Cắt sóng âm trực quan bằng 2 tay nắm `IN` / `OUT`, chỉnh **Gain (50%–200%)**, **Fade In / Fade Out (1.5s)**, **Chuẩn hóa -14 LUFS** (`loudnorm`), và **Lọc tạp âm DSP** (`highpass` + `afftdn`) kèm nghe thử A/B 5 giây trực tiếp.
- **HTTP Headers bắt buộc (`next.config.mjs`):**
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Embedder-Policy: credentialless`
- **Auto-Fallback:** Kiểm tra `SharedArrayBuffer` & `window.crossOriginIsolated` → dùng `@ffmpeg/core-mt`, tự động fallback sang `@ffmpeg/core` (single-thread) khi không hỗ trợ.
- **Quản lý bộ nhớ:** Bắt buộc gọi `ffmpeg.deleteFile` trong `try ... finally` và `URL.revokeObjectURL` để giải phóng RAM ngay sau khi xuất.
- **SEO & PWA:** 12 trang landing page ngách tĩnh (SSG), `sitemap.xml`, `robots.txt` và `public/manifest.json`.
