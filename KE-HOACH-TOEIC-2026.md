# Kế hoạch: nhập 10 đề TOEIC ETS 2026 vào web

Đủ 10 đề × 200 câu Nghe – Đọc ở `/en/mock`, chấm điểm và phát mp3 như đề ETS 2017 đang có.
Nguồn là bản quét sách của chủ dự án, chỉ để tự ôn. Viết ngày 23/12/2026, đang dừng trước bước 2.

## Chuyển sang máy khác

Git chỉ mang theo mã nguồn, kế hoạch này và công cụ. Những thứ sau **không nằm trong git**, phải chép tay (USB, ổ mạng):

- `storage/app/private/nguon/toeic-2026/`: bốn file gốc (khoảng 1,44 GB), kết quả OCR phần Nghe, và `NGUON.txt` ghi link Drive để tải lại.
- Dữ liệu học: chạy `php artisan hoc:sao-luu`, rồi chép file mới nhất trong `storage/app/private/sao-luu/`. Cách phục hồi có trong README.
- `.env`: tạo mới từ `.env.example`, hoặc chép tay.

Không commit PDF, mp3, hình cắt, file JSON của đề hay kết quả OCR: đó là nội dung sách.

Máy mới cần Windows 10 trở lên có OCR tiếng Anh (en-US), PHP 8.4 (có gd, zip), Node, Python 3 và Git for Windows.
Cài web theo README, rồi chạy `php artisan hoc:nhap-toeic` để có lại hai đề mẫu của ETS.
Kiểm bốn file gốc sau khi chép (số byte):

- `goc/listening.pdf`: 219.260.270
- `goc/reading.pdf`: 353.220.461
- `goc/transcript.pdf`: 500.941.953
- `goc/audio.zip`: 363.304.213

## Đã xong

- Phòng thi TOEIC, chấm điểm, trang kết quả, hai đề mẫu của ETS (`hoc:nhap-toeic`). Xem mục "Thi thử TOEIC" trong README.
- Bốn file gốc đã tải đủ về `storage/app/private/nguon/toeic-2026/goc`.
- OCR đủ 144 trang phần Nghe, chữ rất nét: `nguon/toeic-2026/ocr/listening/*.tsv`.
- Công cụ ở `scripts/toeic-2026/`: `ocr.ps1`, `xem-trang.py`, `muc-luc.py`, `ghep-anh.php` (cách dùng ở đầu mỗi file).

Chưa có câu nào của bộ 2026 vào web, chưa sửa mã nguồn cho bộ này.

## Đã biết về các file

- **listening.pdf** là ảnh quét, không có lớp chữ. Mỗi đề 14 trang; đề N bắt đầu ở trang 14 × (N − 1) + 1.
  Trong mỗi đề: trang 3–5 là tranh Part 1, trang 6 là Part 2, trang 7–10 là Part 3, trang 11–13 là Part 4. Câu hỏi xếp hai cột.
- **Hình trong Part 3–4** nằm đầu cột, ngay trên câu 62, 65, 68, 95, 98 (giống nhau ở các trang đã xem).
- **Đáp án phần Nghe** ở trang 142–144: tám đề đầu ở trang 142–143, đề 9–10 ở trang 144. OCR sót câu 1–9 và vài ô lẻ, phải đọc lại bằng mắt.
- **audio.zip** có 540 mp3, 54 file mỗi đề: `E26-T01-07.mp3` là một câu (câu 1–31), `E26-T01-32-34.mp3` là một nhóm ba câu.
  Bỏ qua thư mục `__MACOSX`. Chưa nghe thử, nên chưa chắc trong file đã có quãng nghỉ để trả lời.
- **reading.pdf và transcript.pdf** chưa mở: chưa rõ bố cục, chưa chắc có đáp án phần Đọc.

## Việc cần làm

1. [x] Tải đủ bốn file gốc, `audio.zip` giải nén thử không lỗi. Sang máy khác thì kiểm lại số byte sau khi chép.
2. [ ] Chạy `ocr.ps1` cho `reading.pdf` và `transcript.pdf` (144 trang phần Nghe mất chưa tới 2 phút khi chia ba phần song song).
   Muốn cắt hình phần Nghe thì chạy lại cho `listening.pdf` vào thư mục trống để có ảnh PNG.
3. [ ] Tìm đáp án phần Đọc. Nếu không có thì hỏi chủ dự án, không đoán.
4. [ ] Tách câu 32–100 theo toạ độ hai cột, rồi Part 5–7. Phương án (D) kết thúc khi khoảng cách dòng tăng hẳn.
5. [ ] Cắt tranh Part 1, bảng biểu Part 3–4, bài đọc Part 6–7 thành JPEG.
6. [ ] Lập đáp án 10 × 200 câu, soát bằng mắt với trang gốc.
7. [ ] Sửa phòng thi (`ToeicListeningReading.tsx`) để phát lần lượt mp3 của từng câu, từng nhóm. Hiện chỉ có một băng chung cho cả đề
   (`content.audio`) hoặc giọng máy. `MockPaper` đã nhận `audio` ở mức nhóm và câu; trang kết quả đã có nút nghe lại (`ListenButton`), cần thử lại.
8. [ ] Tạo 10 file JSON theo khung `php artisan hoc:nhap-de --mau=TOEIC-LR`, nhập thử vào bản sao cơ sở dữ liệu.
   Slug gợi ý: `ets-2026-01` đến `ets-2026-10`. Media tự vào `storage/app/private/de-thi/<slug>` và phải đăng nhập mới xem được.
9. [ ] Làm sau cùng: đưa lời thoại từ `transcript.pdf` vào trang kết quả, nếu OCR đủ sạch.

## Xong khi

- [ ] Mỗi đề có đủ 200 câu, đủ phương án, đáp án, hình và 54 mp3; đã soát mắt mọi hình cắt và các câu OCR đáng ngờ.
- [ ] Thi trọn một đề trong trình duyệt với mp3 thật, điểm khớp số câu đúng.
- [ ] Có test cho việc phát theo đoạn, dùng nội dung giả; toàn bộ test, typecheck và build đều đạt.
- [ ] Đã `hoc:sao-luu` trước khi nhập vào dữ liệu thật; đã cập nhật README và trang Nguồn dữ liệu.

Lưu ý: điểm vẫn là ước lượng vì ETS không công bố bảng quy đổi. Bộ này không có Nói – Viết.
