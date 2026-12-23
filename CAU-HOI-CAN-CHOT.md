# Câu hỏi cần bạn chốt — phần giao diện

Ngày 22/12/2026. Giao diện đã dựng xong và chạy được với dữ liệu mẫu. Dưới đây là những chỗ tôi phải tự quyết để không dừng việc, và những chỗ thật sự cần bạn trả lời.

> **Cập nhật 22/12/2026 (lần 4)** — đã trả lời xong **toàn bộ mục B**. Làm xong mục C, D, E
> và **mục F (tài khoản thật, trình độ theo bài kiểm tra đầu vào, nối nốt phần ghi)**.
> Không còn câu hỏi nào treo; việc lớn nhất còn lại là nhập nội dung thật.

## A. Những điều tôi đã tự quyết — bạn đã xác nhận là đúng ý

> Đường dẫn file trong mục này là của bản cũ. Sau khi nối Laravel: `src/lib/*` nay ở
> `resources/js/shared/lib/*`, `src/pages/*` nay nằm trong `Modules/<Tên>/resources/js/pages/`.

1. ~~**Dựng frontend đứng riêng bằng Vite + React + TypeScript + Tailwind v4**, chưa gắn vào Laravel.~~
   Đã gắn vào Laravel 13 ngày 22/12/2026. Các trang bê sang đúng như dự tính: chỉ phải đổi
   react-router sang Inertia, phần thân component không động tới.
2. **Đường dẫn có đoạn ngôn ngữ**: `/zh/today`, `/en/review`. Đổi ngôn ngữ thì giữ nguyên trang đang xem. Link chia sẻ được, và sau này khớp thẳng với middleware Laravel.
3. **Màu nhấn đổi theo ngôn ngữ**: đỏ cho tiếng Trung, xanh cho tiếng Anh. Nhìn là biết đang ở chế độ nào mà không cần đọc chữ.
4. **Toàn bộ chữ giao diện bằng tiếng Việt**, gom ở `src/lib/i18n.ts`.
5. ~~**Dữ liệu mẫu đặt ở `src/data/mock.ts`**~~ — cách này đã trả đúng công: ngày 22/12/2026
   thay hết bằng props Inertia, mỗi `getX(lang)` đổi thành một dòng trong controller.
   File mẫu nay là fixture của test (`resources/js/tests/fixtures.ts`), mã chạy thật không đụng tới.
6. ~~**FSRS tạm dùng bản rút gọn** ở `src/lib/fsrs.ts`.~~
   Đã thay bằng `ts-fsrs` thật ngày 22/12/2026, giữ nguyên chữ ký hàm đúng như dự tính nên
   không trang nào phải sửa. React tính lịch kế tiếp, Laravel lưu trạng thái thẻ và lịch sử ôn.

## B. Cần bạn trả lời

1. ~~**Nối vào Laravel/Inertia luôn hay giữ frontend riêng?**~~
   **Đã chốt: nối luôn, dùng version mới nhất.** Laravel 13.48 + Inertia 3.8 + React 19,
   6 module qua nwidart/laravel-modules 13.6. Lớp API giả MSW bỏ, không cần nữa.

2. ~~**Font chữ Hán dùng gì?**~~
   **Đã chốt: tải về nhúng cục bộ.** `@fontsource/noto-serif-sc`, hai độ đậm 400 và 600,
   chỉ subset chữ Hán giản thể, nằm trong bản build nên offline vẫn đúng mặt chữ.

3. ~~**Bốn nút chấm FSRS hay hai nút?**~~
   **Đã chốt: giữ bốn nút** (Quên / Khó / Tốt / Dễ). Nhờ vậy quy ước "sai" không đổi:
   chấm *Quên* tính là sai, ba mức còn lại tính là đúng — bài tập làm sai vào sổ lỗi sai
   cũng theo đúng quy ước này.

4. ~~**Thứ tự nét chữ Hán — đưa lên sớm hơn?**~~
   Đã làm sớm ở trang Từ vựng (mục D), dữ liệu nét để trong `public/hanzi` nên offline vẫn xem được.

5. ~~**Trang quản trị duyệt nghĩa tiếng Việt — cần riêng hay sửa ngay trong lúc học?**~~
   Đã làm màn hình riêng `/:lang/curate` (mục C), duyệt hàng loạt bằng bàn phím, lưu thẳng
   xuống cơ sở dữ liệu.

6. ~~**Năm câu hỏi trong file kế hoạch gốc**~~ — **đã chốt:**
   - **Trình độ hiện tại:** không tự khai, để **bài kiểm tra đầu vào** đánh giá. Mỗi tài khoản
     một trình độ riêng, lưu trong hồ sơ, làm lại lúc nào cũng được.
   - **Kỳ thi nhắm tới:** không có. Đã **gỡ hẳn đếm ngược ngày thi**; module Exam đổi thành
     "bài đánh giá" theo cấp, làm khi nào muốn.
   - **Số người dùng:** 2. Không mở đăng ký, tài khoản tạo bằng `php artisan hoc:nguoi-dung`.
   - **Phân quyền admin:** không cần (dùng trong nhà, không thương mại). Gate `curate` mở cho
     mọi tài khoản đã đăng nhập.

## C. Việc tôi đã làm tiếp trong lúc chờ — xong cả ba

1. **Nghe và chép** (`src/components/learn/Dictation.tsx`) — đọc câu lên bằng giọng trình duyệt,
   có nút nghe chậm, không lộ chữ cho tới khi chấm. Chấm xong chỉ thẳng chỗ chép sai:
   tiếng Trung so từng chữ Hán, tiếng Anh so từng từ; thiếu dấu câu không tính là sai.
2. **Đọc hiểu** (`src/components/learn/ReadingComprehension.tsx`) — bài đọc nằm trên suốt lúc
   trả lời, bản dịch tiếng Việt giấu đi cho tới khi bấm xem, từ khó để trong bảng tra riêng.
3. **Màn hình duyệt nghĩa tiếng Việt** (`/:lang/curate`) — bảng, đi hết bằng bàn phím
   (`↑↓/jk` đổi dòng, `Enter` sửa rồi lưu, `D` duyệt, `U` bỏ duyệt, `/` về ô tìm).
   Mặc định chỉ hiện từ chưa duyệt nên duyệt xong là dòng tự rời danh sách.
   Đây cũng là câu trả lời sẵn cho câu B5 nếu bạn thấy dùng được.
4. **PWA** — manifest, service worker viết tay, cài ra màn hình chính được, mất mạng vẫn mở app
   và học tiếp phần đã tải; có dải nhắc khi ngoại tuyến.

Kiểm tra: 102 test xanh, `tsc` sạch, `npm run build` chạy được.

## D. Đã làm xong

**Khung Laravel** — Laravel 13.48 (PHP 8.4), 6 module Core/Content/Practice/Review/Exam/Stats,
middleware `lang` đọc đoạn ngôn ngữ của URL, `HandleInertiaRequests` chia sẻ `lang` xuống React.
17 trang React đã về đúng module, bỏ hẳn react-router. 22 test Laravel phủ phần điều hướng mà
test React cũ từng giữ, cộng một test kiểm mọi tên trang Inertia đều có file thật.

**Mục D** — luyện nói (Web Speech API, chấm bằng cách so chữ nghe được; không tính vào điểm
phiên học vì nhận dạng còn phập phù), thứ tự nét chữ Hán ở trang Từ vựng (dữ liệu nét để trong
`public/hanzi`, không gọi CDN nên offline vẫn xem được), font chữ Hán nhúng cục bộ.

**Bảo mật** — `composer audit` + `npm audit` trong CI, Dependabot hằng tuần, chặn dò mật khẩu ở
route đăng nhập (5 lần/phút/IP), ép HTTPS khi chạy production, Gate `curate` cho màn hình duyệt nghĩa.

Kiểm tra: 108 test giao diện + 22 test Laravel đều xanh, `tsc` sạch, `npm run build` chạy được,
`composer audit` và `npm audit` không có lỗ hổng.

## E. Tầng dữ liệu thật — đã làm xong

**Bảng.** 14 bảng chia theo module đúng như kế hoạch: `levels`, `words`, `sentences`,
`grammar_points`, `exercises` (Content); `cards`, `review_logs` (Review); `mistakes` (Practice);
`exam_templates`, `exam_attempts` (Exam); `user_settings` (Core). Chưa làm `lessons`/`lesson_items`
vì chưa có màn hình nào dùng tới.

**Seeder.** Nạp HSK 1–2 và A1–A2 từ `Modules/Content/database/seeders/data/seed.json` — bản xuất
của bộ dữ liệu mẫu cũ, kèm 14 ngày lịch sử ôn để các số liệu tiến độ có cái mà tính.

**Số liệu tiến độ tính từ `review_logs`**, không giữ bảng thống kê riêng: chuỗi ngày học, tỷ lệ
nhớ, số phút hôm nay, 14 ngày gần nhất. Xem `Modules\Stats\Services\Progress`.

**React không còn dữ liệu mẫu.** Cả 17 trang nhận props từ controller. Ba chỗ ghi ngược lên server
đã nối: chấm thẻ (`POST /:lang/review/{card}`), duyệt nghĩa (`PATCH /:lang/curate/{word}`),
chữa câu trong sổ lỗi sai (`PATCH /:lang/mistakes/{mistake}`).

Kiểm tra: 112 test giao diện + 42 test Laravel đều xanh, `tsc` sạch, `npm run build` chạy được,
`composer audit` và `npm audit` không có lỗ hổng.

## F. Tài khoản thật và phần ghi còn thiếu — đã làm xong

**Tài khoản.** Đăng nhập, đăng xuất, đổi mật khẩu thật; mọi route học qua middleware `auth`.
Không mở đăng ký: thêm người bằng `php artisan hoc:nguoi-dung`. Hai tài khoản thử trong seeder
(`hocvien@example.test` có dữ liệu, `nguoithan@example.test` trống), mật khẩu `hocthu123`.
`Learner::current()` bỏ hẳn nhánh dự phòng tài khoản demo. Có test chứng minh hai người không
thấy thẻ, lỗi sai, cài đặt hay lượt đánh giá của nhau.

**Trình độ.** Bảng `placement_attempts` giữ lịch sử từng lượt. Server dựng 20 câu và tự chấm
(`Placement`), xếp vào cấp cao nhất đúng từ 60% số câu trở lên, rồi ghi `user_settings.level_ids`.
Trang Hôm nay và Thống kê đọc cấp từ hồ sơ thay vì đoán theo số từ đã học.

**Bỏ kỳ thi.** Gỡ đếm ngược ở Hôm nay và trang Ôn thi, bỏ cột `exam_targets`, đổi tên mục thành
"Đánh giá". Nộp bài nay lưu thật: server dựng đề theo tỷ lệ các phần đã khai, chấm, lưu
`exam_attempts`, rồi mở báo cáo của đúng lượt vừa nộp. Hết giờ cũng tự nộp, không mất bài.

**Nối nốt phần ghi.** Nút Lưu ở Cài đặt ghi xuống `user_settings`; bài tập làm sai tự vào sổ lỗi
sai (`POST /:lang/practice/{exercise}/wrong`) — nội dung câu hỏi và đáp án đúng do server đọc từ
cơ sở dữ liệu, trình duyệt chỉ báo "câu này tôi làm sai".

Kiểm tra: 117 test giao diện + 82 test Laravel đều xanh, `tsc` sạch, `npm run build` chạy được,
chạy thử thật cả năm luồng ghi (đăng nhập → xếp cấp → nộp bài đánh giá → lưu cài đặt → báo sai
→ đăng xuất).

## G. Việc kế tiếp

Từ vựng thật HSK 1–2 và A1–A2 đã nhập xong ngày 23/12/2026 (`php artisan hoc:nhap-tu`), kèm nghĩa
tiếng Việt dịch nháp. Phần của bạn: **duyệt 100 từ đầu** ở `/zh/curate` và `/en/curate`.

Lộ trình theo năng lực (trang `/zh/roadmap`, `/en/roadmap`) đã xong ngày 23/12/2026: chặng 50 từ,
tự lên cấp, dò từ cấp dưới, và lối vào bài kiểm tra đầu vào ở Hôm nay và Cài đặt.

Câu ví dụ, bài tập và icon PNG cho iOS cũng đã xong ngày 23/12/2026. Còn chuyển sang MySQL khi bạn
bật Laragon.

## H. Phần còn lại của kế hoạch — làm xong ngày 23/12/2026

Ôn từ khó và theo chủ đề, viết chữ có chấm nét, 48 điểm ngữ pháp, bài kiểm tra đo đủ bốn kỹ năng, gõ sai vào sổ lỗi,
sao lưu hằng đêm và cấu hình Docker. Chi tiết và việc còn lại nằm ở mục "Phần còn lại của giai đoạn 2–4" trong file kế hoạch.
