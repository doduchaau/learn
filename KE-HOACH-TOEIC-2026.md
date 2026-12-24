# Kế hoạch: nhập 10 đề TOEIC ETS 2026 vào web

Đủ 10 đề × 200 câu Nghe – Đọc ở `/en/mock`, chấm điểm và phát mp3 như đề ETS 2017 đang có.
Nguồn là bản quét sách của chủ dự án, chỉ để tự ôn. Viết ngày 23/12/2026, xong ngày 24/12/2026: đủ 10 đề đã vào web.

## Chuyển sang máy khác

Đề, băng nghe, lời giải, các file soát tay và tiến độ học đi theo git dưới dạng gói mã hoá trong `database/goi`.
Trên máy mới chỉ cần cài web rồi chạy `php artisan hoc:mo-goi`. Xem mục "Mang dữ liệu sang máy khác bằng git" trong README.

Không commit PDF, mp3, hình cắt, file JSON của đề hay kết quả OCR ở dạng chưa mã hoá: đó là nội dung sách.

Ảnh trang sách (`ocr/`), ảnh cắt câu (`tach/`) và băng nghe giải nén (`audio/`) đã xoá sau khi nhập xong. Chỉ khi cắt lại đề từ đầu
mới cần bốn file gốc (khoảng 1,44 GB, link tải trong `NGUON.txt`) và các công cụ dưới đây.

Khi đó máy cần Windows 10 trở lên có OCR tiếng Anh (en-US), PHP 8.4 (có gd, zip), Node, Python 3 và Git for Windows.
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

- Phòng thi phát lần lượt mp3 của từng câu, từng nhóm, có test bằng nội dung giả.
- Mười đề `ets-2026-01` đến `ets-2026-10`: mỗi đề 200 câu, 54 mp3, 33 hình, lời thoại của cả phần Nghe.

## Đã biết về các file

- **listening.pdf** là ảnh quét, không có lớp chữ. Mỗi đề 14 trang; đề N bắt đầu ở trang 14 × (N − 1) + 1.
  Trong mỗi đề: trang 3–5 là tranh Part 1, trang 6 là Part 2, trang 7–10 là Part 3, trang 11–13 là Part 4. Câu hỏi xếp hai cột.
- **Hình trong Part 3–4** nằm đầu cột, ngay trên câu 62, 65, 68, 95, 98 (giống nhau ở các trang đã xem).
- **Đáp án phần Nghe** ở trang 142–144: tám đề đầu ở trang 142–143, đề 9–10 ở trang 144. OCR sót câu 1–9 và vài ô lẻ, phải đọc lại bằng mắt.
- **audio.zip** có 540 mp3, 54 file mỗi đề: `E26-T01-07.mp3` là một câu (câu 1–31), `E26-T01-32-34.mp3` là một nhóm ba câu.
  Bỏ qua thư mục `__MACOSX`. Đo 18 file: quãng nghỉ trả lời có sẵn (khoảng 5 giây ở Part 1–2, 8 hoặc 12 giây ở Part 3–4).
- **reading.pdf** có 304 trang, đáp án phần Đọc ở trang 302–304.
- **transcript.pdf** có 296 trang, lời thoại tiếng Anh xen bản dịch tiếng Hàn.

## Việc cần làm

1. [x] Tải đủ bốn file gốc, `audio.zip` giải nén thử không lỗi. Sang máy khác thì kiểm lại số byte sau khi chép.
2. [x] Chạy `ocr.ps1` cho cả ba PDF.
3. [x] Tìm đáp án phần Đọc: có trong `reading.pdf`.
4. [x] Tách câu 32–200 bằng `tach-cau.py`, đọc lại bằng Tesseract rồi so hai bản; chỗ lệch thì soát với ảnh trang.
5. [x] Cắt tranh Part 1, bảng biểu Part 3–4, bài đọc Part 6–7 bằng `cat-hinh.py`.
6. [x] Lập đáp án 10 × 200 câu (`dap-an.json`), soát bằng mắt với trang gốc.
7. [x] Phòng thi (`ToeicListeningReading.tsx`) phát lần lượt mp3 của từng câu, từng nhóm; tải lại trang thì nghe tiếp đúng đoạn;
   file hỏng thì cho thử lại hoặc bỏ qua. Trang kết quả nghe lại được cả câu chỉ có mp3, không có lời thoại.
   Phòng thi chuyển đoạn ngay khi mp3 hết, vì quãng nghỉ đã nằm trong file.
8. [x] Tạo 10 file JSON bằng `dung-de.py`, nhập thử vào bản sao cơ sở dữ liệu, rồi nhập vào dữ liệu thật.
   Media nằm ở `storage/app/private/de-thi/<slug>`, phải đăng nhập mới xem được.
9. [x] Đưa lời thoại vào trang kết quả bằng `tach-loi-thoai.py` và `gop-loi-thoai.py`.

## Sửa một câu sai

Thấy câu, đáp án hay lời thoại sai thì sửa trong `nguon/toeic-2026` (`sua-tay.json`, `dap-an.json` hoặc `sua-thoai.json`), rồi chạy từ gốc dự án:

```bash
N=storage/app/private/nguon/toeic-2026
python -I scripts/toeic-2026/gop-loi-thoai.py $N   # chỉ cần khi sửa lời thoại
python -I scripts/toeic-2026/dung-de.py $N
php artisan hoc:sao-luu
php artisan hoc:nhap-de $N/de/ets-2026-*/de.json   # nhập đè theo slug
```

## Xong khi

- [x] Mỗi đề có đủ 200 câu, đủ phương án, đáp án, hình và 54 mp3; đã soát mắt mọi hình cắt và các câu OCR đáng ngờ.
- [x] Thi trọn một đề trong trình duyệt với mp3 thật, điểm khớp số câu đúng.
      Thi đề 1 trong Edge: câu 1 nghe hết băng, 53 đoạn sau tua tới gần cuối. Cố ý đúng 80 và 70 câu, web chấm đúng 80 và 70.
- [ ] Có test cho việc phát theo đoạn, dùng nội dung giả; toàn bộ test, typecheck và build đều đạt.
- [x] Đã `hoc:sao-luu` trước khi nhập vào dữ liệu thật; đã cập nhật README và trang Nguồn dữ liệu.

Lưu ý: điểm vẫn là ước lượng vì ETS không công bố bảng quy đổi. Bộ này không có Nói – Viết.
