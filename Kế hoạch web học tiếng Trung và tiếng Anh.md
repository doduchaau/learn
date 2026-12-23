# Kế hoạch web học tiếng Trung và tiếng Anh

21 thg 12, 2026 · @DEV

## Mục tiêu và phạm vi

Một web cá nhân, phi thương mại, học tiếng Trung và tiếng Anh trong cùng một chỗ, với tiếng Việt là ngôn ngữ giải thích. Bản dùng được đầu tiên (MVP) gồm: chọn cấp độ, học từ vựng, làm bài tập và ôn lặp lại ngắt quãng.

- **Người dùng:** bạn là chính; có sẵn đăng nhập để sau này thêm vài người thân.
- **Hai ngôn ngữ, một lõi:** dùng chung tài khoản, lịch ôn và thống kê; cấp độ tính riêng cho từng ngôn ngữ.
- **Tiêu chí thành công:** học được 15–30 phút mỗi ngày trên điện thoại và máy tính; web tự biết hôm nay cần ôn gì.
- **Chưa làm ở giai đoạn đầu:** ứng dụng di động riêng, mạng xã hội, thanh toán.

## Lộ trình cấp độ

Tiếng Trung theo HSK 3.0, tiếng Anh theo CEFR, và hai thang không quy đổi sang nhau. Kỳ thi HSK 3.0 cấp 1–6 chính thức áp dụng từ 13/12/2026, nên dùng luôn chuẩn mới ([CLI](https://studycli.org/hsk/hsk-levels/)).

| Cấp HSK 3.0 | Từ vựng cộng dồn | Chữ Hán nhận biết | Đợt đưa vào web |
| --- | --- | --- | --- |
| HSK 1 | 300 | 246 | MVP |
| HSK 2 | 500 | 371 | MVP |
| HSK 3 | 1.000 | 655 | Đợt 2 |
| HSK 4 | 2.000 | 1.096 | Đợt 2 |
| HSK 5 | 3.600 | 1.527 | Đợt 3 |
| HSK 6 | 5.400 | 1.940 | Đợt 3 |

| Cấp tiếng Anh | Nội dung chính | Đợt đưa vào web |
| --- | --- | --- |
| A1–A2 | Từ và câu đời sống, ngữ pháp nền | MVP |
| B1–B2 | Đọc, nghe đoạn dài, từ vựng công việc và IT | Đợt 2 |
| C1–C2 | Đọc học thuật, viết, sắc thái từ | Đợt 3 |

**Cách xếp cấp:** bài kiểm tra đầu vào khoảng 20 câu cho mỗi ngôn ngữ, có thể bỏ qua để tự chọn. Lên cấp khi nhớ được ít nhất 80% từ của cấp và đạt từ 70% bài kiểm tra cuối cấp. Hai ngưỡng này là đề xuất, chỉnh được trong cài đặt.

## Tính năng

Mỗi ngày web đưa ra một phiên học theo thứ tự: ôn thẻ đến hạn, học từ mới, làm bài tập, rồi ghi lại lỗi sai.

**Dạng bài tập**

| Dạng bài | Tiếng Trung | Tiếng Anh | Đợt |
| --- | --- | --- | --- |
| Flashcard | Chữ, pinyin, nghĩa, âm thanh | Từ, IPA, nghĩa, âm thanh | MVP |
| Trắc nghiệm, ghép cặp | Có | Có | MVP |
| Điền từ vào câu | Có | Có | MVP |
| Sắp xếp câu | 排列句子, kèm bản dịch Việt | Trật tự từ | MVP |
| Gõ đáp án | Gõ pinyin có thanh điệu, gõ chữ Hán | Chính tả | Đợt 2 |
| Nghe và chép | Câu ngắn | Câu ngắn | Đợt 2 |
| Đọc hiểu | Đoạn theo cấp | Đoạn theo cấp | Đợt 2 |
| Viết tay theo nét | Thứ tự nét | Không áp dụng | Đợt 4 |
| Luyện nói | Nhận dạng giọng nói | Nhận dạng giọng nói | Đợt 4 |

**Chế độ ôn tập**

- **Ôn hằng ngày:** lặp lại ngắt quãng bằng thuật toán FSRS. Bạn chấm Quên, Khó, Tốt hoặc Dễ.
- **Sổ lỗi sai:** câu làm sai tự vào danh sách, ra khỏi danh sách sau 3 lần đúng liên tiếp.
- **Ôn theo chủ đề:** công việc, IT, du lịch, ăn uống.
- **Ôn từ khó:** lọc các thẻ quên nhiều lần.

**Chế độ ôn thi**

- Đề thử có đồng hồ đếm ngược, không xem đáp án giữa chừng.
- Cấu trúc đề khai báo bằng cấu hình (phần thi, số câu, thời gian, điểm đạt) để thêm HSK hay kỳ thi tiếng Anh mà không sửa mã.
- Báo cáo điểm theo kỹ năng, kèm nút ôn lại phần yếu.
- Đếm ngược ngày thi và chia số từ còn lại theo ngày.

**Theo dõi:** chuỗi ngày học, số thẻ đến hạn, tỷ lệ nhớ, tiến độ theo cấp.

## Nguồn nội dung và giấy phép

Dùng dữ liệu mở làm nền, còn nghĩa tiếng Việt là phần tốn công nhất. Giữ web ở chế độ riêng tư và có trang ghi nguồn.

| Nội dung | Nguồn đề xuất | Giấy phép, lưu ý |
| --- | --- | --- |
| Danh sách từ HSK | [Đề cương HSK 3.0](https://studycli.org/wp-content/uploads/2026/04/xinban-hsk-v3-kaoshi-dagang-1219.pdf) | Tài liệu chính thức, chỉ dùng cá nhân; cần tách dữ liệu từ PDF |
| Từ điển Trung–Anh, pinyin | [CC-CEDICT](https://cc-cedict.org/wiki/_export/xhtml/start) | CC BY-SA 4.0 (theo ghi chú trong file bản 22/12/2026) |
| Từ tiếng Anh A1–B2, ngữ pháp | [CEFR-J](https://github.com/openlanguageprofiles/olp-en-cefrj) | Miễn phí, phải trích dẫn nguồn |
| Từ tiếng Anh C1–C2 | [Octanove, cùng kho CEFR-J](https://github.com/openlanguageprofiles/olp-en-cefrj) | CC BY-SA 4.0 |
| Câu ví dụ | Tự soạn (180 câu đầu) và khoảng 5.600 câu Tatoeba | Tự soạn thì không vướng giấy phép; Tatoeba phải ghi nguồn |
| Nét chữ Hán | Thư viện Hanzi Writer | Mã nguồn mở; cần kiểm tra giấy phép dữ liệu nét |
| Phát âm | Giọng đọc sẵn của trình duyệt (Web Speech API) | Miễn phí; chất lượng tùy thiết bị |

**Nghĩa tiếng Việt:** dịch nháp hàng loạt bằng AI, đánh dấu “chưa duyệt”, rồi sửa dần ngay trong lúc học. Mỗi thẻ có nút báo lỗi.

**Đề thi:** tự soạn theo cấu trúc đề. Không sao chép đề từ sách hay trang luyện thi có bản quyền.

## Công nghệ và kiến trúc

Dùng đúng bộ bạn đã quen: Laravel, nwidart/laravel-modules, React với Inertia.js và MySQL.

| Module | Trách nhiệm |
| --- | --- |
| Core | Đăng nhập, hồ sơ, cài đặt |
| Content | Từ, câu, ngữ pháp, bài học, lệnh nhập dữ liệu |
| Practice | Sinh bài tập, chấm điểm, sổ lỗi sai |
| Review | Thẻ ôn, lịch FSRS, lịch sử ôn |
| Exam | Cấu trúc đề, lượt thi, báo cáo |
| Stats | Tiến độ, chuỗi ngày học |

- **Một lõi cho hai ngôn ngữ:** phân biệt bằng cột ngôn ngữ; phần riêng (pinyin, nét chữ, IPA) nằm trong trường mở rộng.
- **FSRS:** dùng [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) (TypeScript, giấy phép MIT) ở phía React; Laravel lưu trạng thái thẻ và lịch sử ôn.
- **Giao diện:** ưu tiên điện thoại, thêm PWA để mở như ứng dụng.
- **Triển khai:** Docker trên máy ở nhà (Mac mini được) hoặc VPS nhỏ. Truy cập từ ngoài qua VPN hoặc tunnel, không mở cổng trực tiếp.
- **Sao lưu:** xuất MySQL hằng đêm, giữ thêm một bản ở máy khác.

## Cơ sở dữ liệu

Tách nội dung dùng chung khỏi tiến độ từng người, để nhập lại dữ liệu mà không mất lịch ôn.

| Bảng | Cột chính |
| --- | --- |
| `levels` | language, code, order |
| `words` | language, level\_id, term, reading, meaning\_vi, meaning\_en, extra (JSON), source, reviewed |
| `sentences` | language, level\_id, text, reading, translation\_vi, audio\_path, source |
| `grammar_points` | language, level\_id, title, explanation\_vi |
| `lessons`, `lesson_items` | level\_id, topic, item\_type, item\_id |
| `exercises` | type, level\_id, payload (JSON), answer (JSON) |
| `cards` | user\_id, item\_type, item\_id, direction, state, stability, difficulty, due\_at |
| `review_logs` | card\_id, rating, reviewed\_at, duration\_ms |
| `mistakes` | user\_id, exercise\_id, correct\_streak |
| `exam_templates`, `exam_attempts` | sections (JSON), user\_id, score, detail (JSON) |

Mỗi từ tạo nhiều thẻ theo chiều hỏi (nhìn chữ đoán nghĩa, nhìn nghĩa đoán chữ, nghe đoán từ), mỗi chiều có lịch riêng.

## Lộ trình triển khai

Làm theo từng giai đoạn dùng được ngay, không chờ đủ tính năng.

*Diagram: Sau 5 tuần đã có bản học được, hoàn chỉnh cuối tháng 4/2027 (Lộ trình 5 giai đoạn, 2027)*

+ Giai đoạn 0 · Chuẩn bị dữ liệu · 04/01 – 10/01 · Xong khi: nhập được từ HSK 1–2 và A1–A2 vào MySQL
+ Giai đoạn 1 · MVP: học và ôn FSRS · 11/01 – 07/02 · Xong khi: bạn học thật 7 ngày liên tục không lỗi chặn
+ Giai đoạn 2 · Thêm bài tập, HSK 3–4, B1–B2 · 15/02 – 07/03 · Xong khi: gõ, nghe, đọc hiểu và sổ lỗi sai chạy được
+ Giai đoạn 3 · Ôn thi, HSK 5–6, C1–C2 · 08/03 – 28/03 · Xong khi: làm trọn một đề thử và xem báo cáo điểm
+ Giai đoạn 4 · Viết nét, luyện nói, PWA · 29/03 – 25/04 · Xong khi: dùng ổn trên điện thoại, có sao lưu tự động
+ Nghỉ Tết 08/02 – 14/02. Giả định làm 8–10 giờ mỗi tuần.

**Việc của giai đoạn 0 và 1**

- [x] Tạo dự án Laravel, cài 6 module, dựng bảng và seeder, đăng nhập thật (2 tài khoản)
- [x] Viết lệnh nhập CC-CEDICT, danh sách HSK 1–2, CEFR-J A1–A2 (`php artisan hoc:nhap-tu`, 23/12/2026)
- [x] Màn hình duyệt nghĩa tiếng Việt (bàn phím, duyệt hàng loạt, lưu qua `PATCH /:lang/curate/{word}`)
- [x] Dịch nháp nghĩa tiếng Việt cho toàn bộ HSK 1–2 và A1–A2 (2.799 từ)
- [ ] Duyệt 100 từ đầu — việc của bạn, ở `/zh/curate` và `/en/curate`
- [x] 180 câu ví dụ tự soạn và khoảng 4.000 bài tập sinh từ từ vựng (`php artisan hoc:sinh-bai-tap`, 23/12/2026)
- [x] Màn hình flashcard và lịch FSRS (ts-fsrs tính ở React, Laravel lưu thẻ + `review_logs`)
- [x] Trắc nghiệm, điền từ, sắp xếp câu, nối cặp
- [x] Lộ trình theo năng lực: chặng 50 từ, tự lên cấp khi đủ 80% từ và 70% bài cuối cấp, dò từ cấp dưới (23/12/2026)
- [x] Trang tổng quan “Hôm nay” (số liệu tính từ `review_logs`)

Làm sớm hơn kế hoạch, lấy từ giai đoạn 2–4: nghe và chép, đọc hiểu, luyện nói, thứ tự nét,
bài đánh giá và báo cáo điểm, PWA. Phần ghi đã nối đủ: chấm thẻ, duyệt nghĩa, chữa lỗi sai,
bài tập sai vào sổ, nộp bài đánh giá, xếp cấp, lưu cài đặt, đổi mật khẩu.

**Phần còn lại của giai đoạn 2–4** (23/12/2026)

- [x] HSK 3–6 và B1–C2, bài đọc hiểu đủ 12 cấp, thi thử HSK 3–6
- [x] Thi thử TOEIC đủ bốn kỹ năng từ đề mẫu của ETS (`php artisan hoc:nhap-toeic`, 23/12/2026)
- [x] Ôn từ khó và ôn theo chủ đề (công việc, IT, du lịch, ăn uống)
- [x] Gõ sai và viết sai cũng vào sổ lỗi sai
- [x] Viết tay theo nét, có chấm
- [x] Ngữ pháp 48 điểm cho đủ 12 cấp, kèm bài tập
- [x] Bài đầu vào và bài cuối cấp đo cả nghe, đọc, ngữ pháp; nút ôn lại phần yếu mở đúng dạng bài
- [x] Lệnh sao lưu, lịch hằng đêm, giữ thêm một bản ở nơi khác
- [ ] Bật lịch sao lưu trên máy chạy thật (Docker, hoặc tác vụ Windows)
- [ ] Chạy thử `compose.yaml` trên máy có Docker
- [ ] Dùng thật 7 ngày liên tục, và dùng thử trên điện thoại — việc của bạn

Không làm: bảng `lessons`/`lesson_items`, vì chặng 50 từ và ôn theo chủ đề đã thay vai trò đó.

## Rủi ro và quyết định cần chốt

Rủi ro lớn nhất là tốn thời gian làm nội dung hơn là viết mã.

| Rủi ro | Cách giảm |
| --- | --- |
| Nghĩa tiếng Việt dịch sai | Đánh dấu chưa duyệt, có nút báo lỗi, ưu tiên duyệt từ sắp học |
| Làm quá nhiều tính năng rồi bỏ dở | Chốt MVP, dùng thật trước khi làm tiếp |
| Thẻ đến hạn dồn quá nhiều | Giới hạn mặc định 10 từ mới mỗi ngôn ngữ mỗi ngày |
| Nhận dạng giọng nói không ổn định | Để ở giai đoạn cuối, không tính vào điểm |

**Cần bạn chốt** — đã chốt hết ngày 22/12/2026

- [x] Trình độ hiện tại: để bài kiểm tra đầu vào đánh giá, mỗi tài khoản một trình độ riêng.
- [x] Kỳ thi nhắm tới: không có. Bỏ đếm ngược ngày thi; Exam thành bài đánh giá theo cấp.
- [x] Số người dùng: 2, không thương mại, không phân quyền admin, không mở đăng ký.
- [x] Chấm FSRS: giữ bốn nút (Quên / Khó / Tốt / Dễ).
- [ ] Trình độ tiếng Trung và tiếng Anh hiện tại của bạn?
- [ ] Định thi kỳ nào (HSK cấp mấy, IELTS, TOEIC) và khi nào?
- [ ] Chỉ mình bạn dùng, hay có thêm người thân?
- [ ] Chạy trên máy ở nhà hay thuê VPS?
- [ ] Mỗi tuần làm được bao nhiêu giờ?
