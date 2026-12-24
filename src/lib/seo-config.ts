export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoPageConfig {
  slug: string;
  title: string;
  description: string;
  h1: string;
  subtitle: string;
  faqs: [SeoFaqItem, SeoFaqItem, SeoFaqItem];
}

export const SEO_PAGES: SeoPageConfig[] = [
  {
    slug: "mp4-to-mp3",
    title: "MP4 to MP3 Converter Online (No Upload) — ClipToMp3",
    description:
      "Chuyển đổi video MP4 sang MP3 128kbps & 192kbps trực tiếp trên trình duyệt bằng FFmpeg WebAssembly. 100% xử lý tại máy, không upload lên server.",
    h1: "Chuyển đổi MP4 sang MP3 trực tiếp tại máy",
    subtitle:
      "Tách âm thanh chất lượng phòng thu từ file MP4 ngay trên trình duyệt — cắt sóng âm, chỉnh Gain/Fade và gắn ID3 Tag không cần tải file lên server.",
    faqs: [
      {
        question: "File MP4 của tôi có bị tải lên máy chủ khi chuyển sang MP3 không?",
        answer:
          "Hoàn toàn không. ClipToMp3 chạy lõi FFmpeg WebAssembly trực tiếp trên thiết bị của bạn, giữ nguyên sự riêng tư tuyệt đối cho mọi video cá nhân.",
      },
      {
        question: "ClipToMp3 hỗ trợ chuyển MP4 sang MP3 ở chất lượng nào?",
        answer:
          "Bạn có thể chọn xuất MP3 ở mức 128kbps, 192kbps, 320kbps hoặc WAV Lossless (PCM 16-bit), kèm cắt đoạn, chuẩn hóa -14 LUFS và lọc tạp âm DSP hoàn toàn miễn phí.",
      },
      {
        question: "Tôi có thể cắt một đoạn ngắn trong video MP4 trước khi xuất MP3 không?",
        answer:
          "Có. Ở Bước 2 (Studio), bạn chỉ cần kéo thanh chọn vùng sóng âm hoặc nhập thời gian Start/End để tách đúng đoạn âm thanh mong muốn.",
      },
    ],
  },
  {
    slug: "mov-to-mp3",
    title: "MOV to MP3 Converter Online — Nhanh & Bảo Mật | ClipToMp3",
    description:
      "Tách âm thanh từ video MOV (QuickTime, iPhone, macOS) sang file MP3 ngay trên trình duyệt. Xử lý 100% cục bộ, hỗ trợ cắt đoạn và gắn ảnh bìa.",
    h1: "Chuyển đổi video MOV sang MP3 siêu nhanh",
    subtitle:
      "Tương thích hoàn hảo với file quay .MOV từ iPhone, iPad và QuickTime macOS. Không giới hạn dung lượng trên máy tính, bảo mật 100% tại trình duyệt.",
    faqs: [
      {
        question: "File MOV dung lượng lớn quay từ iPhone có tách được không?",
        answer:
          "Có. Trên máy tính, ClipToMp3 xử lý trực tiếp qua WebAssembly đa luồng mà không tốn thời gian upload. Trên điện thoại, nên tách từng file dưới 200MB để tránh tràn RAM.",
      },
      {
        question: "Chuyển MOV sang MP3 có giữ nguyên độ rõ của giọng nói không?",
        answer:
          "Có. Chọn mức 192kbps kết hợp thanh trượt Gain (50%–200%) giúp giọng nói rõ ràng và đều âm hơn trước khi xuất file.",
      },
      {
        question: "Tôi có cần cài phần mềm QuickTime hay FFmpeg trên máy không?",
        answer:
          "Không cần cài đặt bất kỳ phần mềm nào. Toàn bộ bộ giải mã đã tích hợp sẵn ngay trong trình duyệt của bạn.",
      },
    ],
  },
  {
    slug: "mkv-to-mp3",
    title: "MKV to MP3 Converter — Tách Âm Thanh Video MKV | ClipToMp3",
    description:
      "Tách audio MP3 từ file video MKV nhanh chóng ngay trên trình duyệt với FFmpeg WebAssembly. Không upload dữ liệu, hỗ trợ cắt đoạn và chỉnh ID3 Tag.",
    h1: "Tách âm thanh từ video MKV sang MP3",
    subtitle:
      "Giải mã mượt mà container MKV trực tiếp bằng FFmpeg WebAssembly ngay trên máy bạn — cắt trích đoạn âm thanh và xuất MP3 chỉ trong 3 bước.",
    faqs: [
      {
        question: "Vì sao một số file MKV không hiện sóng âm xem trước nhưng vẫn xuất MP3 được?",
        answer:
          "Trình duyệt mặc định có thể không phát trực tiếp một số codec trong MKV, nhưng lõi FFmpeg của ClipToMp3 vẫn giải mã và tách MP3 chính xác. Bạn chỉ cần nhập thời gian Start/End nếu muốn cắt đoạn.",
      },
      {
        question: "Dung lượng file sau khi chuyển từ MKV sang MP3 giảm bao nhiêu?",
        answer:
          "Thông thường dung lượng giảm từ 85% đến 96% vì toàn bộ luồng hình ảnh được loại bỏ hoàn toàn, chỉ giữ lại âm thanh MP3 gọn nhẹ.",
      },
      {
        question: "Tôi có thể gắn tên bài hát và ảnh bìa cho file MP3 vừa tách từ MKV không?",
        answer:
          "Có. Ở Bước 3, bạn có thể điền Title, Artist, Album và tải ảnh bìa vuông 1:1 để gắn trực tiếp vào metadata ID3 của file MP3.",
      },
    ],
  },
  {
    slug: "webm-to-mp3",
    title: "WebM to MP3 Converter — Tách Nhạc WebM Tại Máy | ClipToMp3",
    description:
      "Chuyển đổi video WebM (VP8/VP9/Opus) sang MP3 tương thích mọi thiết bị phát nhạc. Xử lý 100% trên trình duyệt, không cần đăng ký tài khoản.",
    h1: "Chuyển đổi WebM sang MP3 tương thích mọi thiết bị",
    subtitle:
      "Biến các bản ghi màn hình hoặc video WebM thành file MP3 chuẩn phổ thông để nghe trên điện thoại, xe hơi và mọi trình phát âm thanh.",
    faqs: [
      {
        question: "ClipToMp3 có xử lý được file WebM sử dụng âm thanh Opus không?",
        answer:
          "Có. Lõi FFmpeg tích hợp sẵn bộ giải mã Opus/Vorbis và mã hóa sang chuẩn MP3 (libmp3lame) mượt mà ngay trên trình duyệt.",
      },
      {
        question: "Tôi có thể tăng âm lượng cho video WebM quay màn hình bị nhỏ tiếng không?",
        answer:
          "Có. Trong Studio Bước 2, bạn có thể kéo thanh trượt Âm lượng (Gain) lên tối đa 200% trước khi xuất file MP3.",
      },
      {
        question: "Tốc độ chuyển đổi WebM sang MP3 mất bao lâu?",
        answer:
          "Nhờ chạy cục bộ bằng WebAssembly đa luồng (SharedArrayBuffer), quá trình tách âm thanh diễn ra gần như tức thì mà không phải chờ tải file lên mạng.",
      },
    ],
  },
  {
    slug: "avi-to-mp3",
    title: "AVI to MP3 Converter — Tách Âm Thanh Video AVI | ClipToMp3",
    description:
      "Chuyển file video AVI cũ sang định dạng âm thanh MP3 gọn nhẹ ngay trên trình duyệt. Xử lý cục bộ bảo mật, cắt sóng âm và gắn thẻ ID3 đầy đủ.",
    h1: "Chuyển đổi video AVI sang MP3 gọn nhẹ",
    subtitle:
      "Trích xuất âm thanh từ các tệp AVI dung lượng lớn sang MP3 128kbps hoặc 192kbps ngay tại trình duyệt mà không cần cài đặt phần mềm.",
    faqs: [
      {
        question: "Video AVI cũ dung lượng nặng có chuyển sang MP3 được không?",
        answer:
          "Được. FFmpeg WebAssembly hỗ trợ đa số chuẩn âm thanh trong file AVI và nén lại thành MP3 nhỏ gọn chỉ còn một phần nhỏ dung lượng ban đầu.",
      },
      {
        question: "Có thể thêm hiệu ứng mờ dần đầu và cuối (Fade In / Fade Out) không?",
        answer:
          "Có. Bạn chỉ cần bật tùy chọn Fade In (1.5s) và Fade Out (1.5s) ở Bước 2 để đoạn âm thanh mở đầu và kết thúc tự nhiên hơn.",
      },
      {
        question: "Sau khi xuất MP3, dữ liệu file AVI có còn lưu lại trên trình duyệt không?",
        answer:
          "Không. Ngay sau khi tạo file MP3 xong, ClipToMp3 tự động xóa toàn bộ dữ liệu tạm trong bộ nhớ WebAssembly để giải phóng RAM.",
      },
    ],
  },
  {
    slug: "iphone-video-to-mp3",
    title: "Chuyển Video iPhone sang MP3 (MOV/MP4) — ClipToMp3",
    description:
      "Tách âm thanh MP3 từ video quay bằng iPhone trực tiếp trên Safari hoặc máy tính. Không upload video riêng tư, hỗ trợ cắt đoạn và gắn ảnh bìa.",
    h1: "Tách âm thanh MP3 từ Video iPhone",
    subtitle:
      "Chuyển các đoạn ghi hình MOV/MP4 từ thư viện ảnh iPhone thành file MP3 sắc nét — không gửi video riêng tư lên bất kỳ máy chủ nào.",
    faqs: [
      {
        question: "Tôi có thể tách nhạc từ video iPhone ngay trên điện thoại không?",
        answer:
          "Có. Giao diện ClipToMp3 được tối ưu 1 cột dọc cho thao tác ngón cái trên điện thoại và có thể thêm ra màn hình chính như một ứng dụng độc lập (PWA).",
      },
      {
        question: "Nếu video quay trên iPhone nặng trên 200MB thì nên xử lý thế nào?",
        answer:
          "Để tránh trình duyệt di động giới hạn bộ nhớ RAM, với file lớn hơn 200MB bạn nên xử lý từng file một hoặc mở ClipToMp3 trên máy tính để đạt tốc độ cao nhất.",
      },
      {
        question: "Âm thanh tách ra có dùng làm tư liệu chỉnh sửa hoặc nghe offline được không?",
        answer:
          "Có. File MP3 xuất ra ở chuẩn 192kbps kèm đầy đủ ID3 Tag, phát trực tiếp được trên ứng dụng Tệp (Files) của iOS và mọi phần mềm dựng phim.",
      },
    ],
  },
  {
    slug: "zoom-recording-to-mp3",
    title: "Chuyển Bản Ghi Zoom sang MP3 Bảo Mật — ClipToMp3",
    description:
      "Tách âm thanh cuộc họp Zoom, Google Meet, Microsoft Teams sang MP3 nhẹ để lưu trữ hoặc chuyển giọng nói thành văn bản. 100% xử lý tại máy, không lộ dữ liệu nội bộ.",
    h1: "Tách âm thanh bản ghi cuộc họp Zoom sang MP3",
    subtitle:
      "Giảm hơn 90% dung lượng video họp nội bộ để dễ dàng nghe lại hoặc đưa vào công cụ ghi chú AI — dữ liệu mật tuyệt đối không rời khỏi máy tính của bạn.",
    faqs: [
      {
        question: "Dùng ClipToMp3 cho bản ghi họp nội bộ công ty có an toàn không?",
        answer:
          "Rất an toàn. Toàn bộ quá trình tách âm thanh chạy 100% offline trên trình duyệt của bạn, không có bất kỳ luồng upload video nào lên server bên thứ ba.",
      },
      {
        question: "Nên chọn bitrate 128kbps hay 192kbps cho file họp Zoom?",
        answer:
          "Với giọng nói cuộc họp hoặc bài giảng, mức 128kbps đã rất rõ ràng và cho dung lượng cực nhẹ, thuận tiện lưu trữ dài hạn hoặc gửi qua email.",
      },
      {
        question: "Tôi có thể cắt bỏ phần chờ đầu giờ của cuộc họp Zoom không?",
        answer:
          "Có. Kéo thanh chọn vùng trên biểu đồ sóng âm ở Bước 2 để cắt bỏ đoạn im lặng đầu và cuối cuộc họp trước khi xuất file MP3.",
      },
    ],
  },
  {
    slug: "video-to-podcast-audio",
    title: "Video to Podcast Audio — Đóng Gói MP3 & ID3 Tag | ClipToMp3",
    description:
      "Chuyển video quay Podcast sang file âm thanh MP3 192kbps, cắt đoạn sóng âm, thêm Fade In/Out, chỉnh Gain và gắn đầy đủ Title, Artist, Album, ảnh bìa vuông 1:1.",
    h1: "Chuyển Video thành Audio Podcast chuẩn xuất bản",
    subtitle:
      "Biến bản quay video Podcast thành tập audio MP3 192kbps hoàn chỉnh với công cụ cắt sóng âm trực quan, hiệu ứng Fade mượt mà và trình đóng gói ID3 Tag.",
    faqs: [
      {
        question: "ClipToMp3 hỗ trợ gắn những thông tin ID3 nào cho tập Podcast?",
        answer:
          "Bạn có thể gắn trực tiếp Tên tập (Title / TIT2), Tác giả hoặc Host (Artist / TPE1), Tên chương trình (Album / TALB) và ảnh bìa vuông 1:1 (APIC).",
      },
      {
        question: "Làm sao để mở đầu và kết thúc tập Podcast mượt mà hơn?",
        answer:
          "Hãy bật Fade In (1.5s) và Fade Out (1.5s) trong bảng Thông số & Preset ở Bước 2 để âm thanh tăng giảm tự nhiên, không bị khựng đột ngột.",
      },
      {
        question: "Tập Podcast quay hơi nhỏ tiếng có tăng âm lượng ngay trong Studio được không?",
        answer:
          "Có. Bạn có thể kéo thanh trượt Gain lên từ 110% đến 200% để nâng mức âm lượng giọng nói trước khi xuất file MP3.",
      },
    ],
  },
  {
    slug: "tach-nhac-tu-video",
    title: "Tách Nhạc Từ Video Online Miễn Phí — Không Upload | ClipToMp3",
    description:
      "Tách nhạc MP3 từ video MP4, MOV, MKV, WebM, AVI trực tiếp ngay trên trình duyệt. Cắt đúng đoạn nhạc yêu thích, thêm Fade In/Out và tải về tức thì.",
    h1: "Tách nhạc từ Video sang MP3 nhanh & sắc nét",
    subtitle:
      "Lấy trọn vẹn bản nhạc hoặc đoạn điệp khúc yêu thích từ bất kỳ video nào ngay tại máy — không chờ tải lên, không dính quảng cáo phiền phức.",
    faqs: [
      {
        question: "Tách nhạc từ video bằng ClipToMp3 có bị giảm chất lượng âm thanh không?",
        answer:
          "ClipToMp3 sử dụng bộ mã hóa chuẩn phòng thu libmp3lame ở mức 192kbps giúp giữ độ chi tiết và chiều sâu âm thanh rõ nét cho nhu cầu nghe nhạc hàng ngày.",
      },
      {
        question: "Tôi có thể nghe thử đúng đoạn nhạc đã cắt trước khi tải về không?",
        answer:
          "Có. Sau khi kéo chọn đoạn nhạc trên biểu đồ sóng âm ở Bước 2, bấm nút 'Nghe thử đoạn cắt' để kiểm tra chính xác điểm bắt đầu và kết thúc.",
      },
      {
        question: "Tách nhạc xong có lưu tên bài hát và hình ảnh album được không?",
        answer:
          "Có. Ở Bước 3 bạn có thể đặt tên bài hát, tên ca sĩ, album và chọn ảnh bìa vuông để hiển thị đẹp mắt trên trình phát nhạc.",
      },
    ],
  },
  {
    slug: "chuyen-mp4-sang-mp3",
    title: "Chuyển MP4 sang MP3 Online Nhanh & Bảo Mật — ClipToMp3",
    description:
      "Công cụ chuyển MP4 sang MP3 xử lý 100% trên trình duyệt bằng WebAssembly. Tốc độ cao, hỗ trợ cắt đoạn âm thanh, tăng giảm Gain và gắn ID3 Tag.",
    h1: "Chuyển file MP4 sang MP3 ngay trên trình duyệt",
    subtitle:
      "Chỉ cần kéo thả file MP4, tinh chỉnh đoạn cắt trên sóng âm và xuất file MP3 128kbps/192kbps tức thì — không upload file lên máy chủ.",
    faqs: [
      {
        question: "Chuyển MP4 sang MP3 trên ClipToMp3 có giới hạn số file hay số lần không?",
        answer:
          "Hoàn toàn không giới hạn. ClipToMp3 là dự án mã nguồn mở miễn phí, cho phép bạn xử lý hàng loạt không giới hạn số lượng file và tải tất cả về dưới dạng tệp .ZIP.",
      },
      {
        question: "Vì sao chuyển MP4 sang MP3 tại đây nhanh hơn các web thông thường?",
        answer:
          "Các trang web truyền thống bắt bạn phải upload cả file video nặng lên server rồi tải ngược về. ClipToMp3 xử lý trực tiếp ngay trên trình duyệt nên tiết kiệm toàn bộ thời gian truyền tải.",
      },
      {
        question: "Tôi có thể đổi tên file MP3 trước khi tải xuống không?",
        answer:
          "Có. Ô 'Tên bài / Tập Podcast (Title)' ở Bước 3 sẽ vừa được gắn làm tiêu đề ID3 vừa được dùng làm tên file `.mp3` tải về máy.",
      },
    ],
  },
  {
    slug: "tach-am-thanh-video-offline",
    title: "Tách Âm Thanh Video Offline Ngay Trên Trình Duyệt — ClipToMp3",
    description:
      "Giải pháp tách âm thanh từ video 100% cục bộ bằng FFmpeg WebAssembly, không upload dữ liệu. Hỗ trợ cài đặt PWA như ứng dụng gốc trên điện thoại và máy tính.",
    h1: "Tách âm thanh Video 100% tại máy, không upload",
    subtitle:
      "Mọi bước cắt sóng âm, nén MP3 và đóng gói thẻ ID3 đều thực hiện cục bộ trong trình duyệt — bảo vệ tuyệt đối quyền riêng tư cho tài liệu và video cá nhân.",
    faqs: [
      {
        question: "ClipToMp3 hoạt động 100% tại máy theo cơ chế nào?",
        answer:
          "Ứng dụng chạy trực tiếp FFmpeg biên dịch sang WebAssembly ngay trong trình duyệt của bạn. Sau khi bộ lõi được tải về trình duyệt, file video của bạn không hề đi qua internet.",
      },
      {
        question: "Tôi có thể cài ClipToMp3 ra màn hình chính điện thoại không?",
        answer:
          "Có. ClipToMp3 hỗ trợ chuẩn PWA (Progressive Web App), cho phép bạn thêm biểu tượng ứng dụng ra màn hình chính để mở toàn màn hình nhanh chóng.",
      },
      {
        question: "Xử lý tại máy có làm nặng bộ nhớ trình duyệt không?",
        answer:
          "Không. Ngay sau khi xuất file MP3 hoàn tất, hệ thống tự động gọi lệnh dọn sạch tệp tạm trong RAM WebAssembly và giải phóng toàn bộ Object URL.",
      },
    ],
  },
  {
    slug: "cat-nhac-tu-video",
    title: "Cắt Nhạc Từ Video & Xuất MP3 Chuẩn Xác — ClipToMp3",
    description:
      "Cắt đúng đoạn nhạc yêu thích từ video MP4, MOV, MKV, WebM, AVI với trình cắt sóng âm trực quan. Hỗ trợ Fade In/Out 1.5s, chỉnh âm lượng và xuất MP3 tức thì.",
    h1: "Cắt nhạc từ Video trực quan theo sóng âm",
    subtitle:
      "Chọn chính xác từng giây đoạn âm thanh cần giữ lại trên biểu đồ Waveform, nghe thử ngay lập tức và xuất file MP3 mượt mà với hiệu ứng Fade In/Out.",
    faqs: [
      {
        question: "Làm thế nào để cắt đúng đoạn nhạc tôi cần trong video dài?",
        answer:
          "Bạn có thể kéo trực tiếp hai đầu vùng chọn màu cam trên biểu đồ sóng âm hoặc nhập chính xác thời gian Start và End (định dạng MM:SS) ở Bước 2.",
      },
      {
        question: "Đoạn nhạc cắt ra có bị giật tiếng ở đầu và cuối không?",
        answer:
          "Bạn chỉ cần tích chọn Fade In (1.5s) và Fade Out (1.5s) để tạo hiệu ứng vào/ra êm ái, loại bỏ hoàn toàn cảm giác bị cắt ngang đột ngột.",
      },
      {
        question: "Đoạn nhạc sau khi cắt có thể dùng làm nhạc nền hoặc nhạc chuông không?",
        answer:
          "Có. File xuất ra là định dạng MP3 chuẩn phổ thông (128kbps hoặc 192kbps), dễ dàng chèn vào ứng dụng dựng video hoặc sử dụng làm nhạc chuông.",
      },
    ],
  },
];

export function getSeoPageBySlug(slug: string): SeoPageConfig | undefined {
  return SEO_PAGES.find((page) => page.slug === slug);
}
