# Web học tiếng Trung & tiếng Anh

Laravel 13 + Inertia 3 + React 19, chia theo module (nwidart/laravel-modules).
Tiếng Việt là ngôn ngữ giải thích; một lõi dùng chung cho cả hai ngôn ngữ học.
Kế hoạch gốc: `Kế hoạch web học tiếng Trung và tiếng Anh.md`.

## Chạy

```bash
composer install
npm install
cp .env.example .env && php artisan key:generate   # lần đầu
php artisan migrate --seed                          # tạo bảng + bộ mẫu nhỏ
php artisan hoc:nhap-tu --tai                       # nhập từ vựng thật HSK 1–6, A1–C2
php artisan hoc:sinh-bai-tap                        # sinh bài tập từ các từ và câu vừa nhập
php artisan hoc:nhap-de                             # nhập bốn đề thi thử mẫu HSK 3–6
npm run hanzi                                       # chép dữ liệu nét chữ Hán vào public/hanzi

php artisan serve    # http://localhost:8000
npm run dev          # Vite ở cửa sổ khác

npm test             # test giao diện
php artisan test     # test Laravel
npm run typecheck
npm run build
```

## Tài khoản

Web dùng cho hai người nên **không có đăng ký công khai**. Thêm người, hoặc đặt lại mật khẩu:

```bash
php artisan hoc:nguoi-dung            # lệnh sẽ hỏi email, tên, mật khẩu
php artisan hoc:nguoi-dung ten@vi.du --name="Tên" --password=...
```

Seeder tạo sẵn hai tài khoản thử: `hocvien@example.test` (có sẵn dữ liệu học) và
`nguoithan@example.test` (trống), mật khẩu `hocthu123`. Mỗi tài khoản có trình độ, lịch ôn,
sổ lỗi sai và cài đặt riêng. `Modules\Core\Services\Learner` là chỗ duy nhất trả về
"người học hiện tại"; mọi route học đều qua middleware `auth`.

Dev đang để SQLite cho khỏi phải bật dịch vụ. Chạy thật thì mở khối MySQL trong `.env`
(kế hoạch chốt MySQL) rồi `php artisan migrate --seed`.

## Nhập từ vựng

```bash
php artisan hoc:nhap-tu --tai     # tải nguồn về storage/app/private/nguon rồi nhập cả hai ngôn ngữ
php artisan hoc:nhap-tu zh        # chỉ nhập tiếng Trung, dùng file đã tải
php artisan hoc:nhap-tu --cap=B1  # chỉ nhập tới hết một cấp
php artisan hoc:sinh-bai-tap      # chạy sau khi nhập
```

| Cấp | Số từ | Nguồn |
| --- | --- | --- |
| HSK 1–2 | 497 (500 mục, gộp 3 cặp đồng tự 点, 过, 花) | đề cương HSK 3.0; nghĩa Anh, chữ phồn thể từ CC-CEDICT |
| HSK 3–6 | 4.690 | complete-hsk-vocabulary (MIT); nghĩa Việt từ CVDICT (CC BY-SA 4.0), sửa tay chừng 780 từ |
| A1–B2 | 6.858 | CEFR-J; phiên âm Anh–Mỹ từ ipa-dict |
| C1–C2 | 1.784 | Octanove (CC BY-SA 4.0) |

Nghĩa B1–C2: khoảng 2.100 từ soạn tay (`nghia-en-soat.tsv`), còn lại chọn tự động từ Wiktionary và cặp
CC-CEDICT/CVDICT; cột `doi_chieu` trong `cefrj-b1-c2-nghia.tsv` ghi mấy nguồn cùng cho nghĩa đó.
Từ mới nhập xếp chặng theo độ thông dụng (`words.frequency_rank`).

Muốn lấy bản nguồn mới: `python -I scripts/xay_du_lieu.py <thư mục> --tai` rồi nhập lại. Sửa nghĩa trong
`nghia-en-soat.tsv`, `nghia-zh-soat.tsv` thì script luôn ưu tiên.

Không lấy dữ liệu từ study4.com: điều khoản của họ cấm sao chép đề, câu hỏi và cấm dùng công cụ trích xuất.

Danh sách HSK và **nghĩa tiếng Việt dịch nháp** nằm ở `Modules/Content/database/data/*.tsv`.
Chạy lại lệnh bao nhiêu lần cũng được: id từ, lịch ôn, nghĩa tiếng Việt và ngày duyệt giữ nguyên.
Vì vậy sửa file `.tsv` không đổi nghĩa của từ đã nhập — sửa ở màn hình duyệt nghĩa.

Lệnh nhập cũng nạp 180 **câu ví dụ tự soạn** (`cau-zh.tsv`, `cau-en.tsv`) và khoảng 5.600 câu Tatoeba
(`cau-tatoeba-*.tsv`, CC BY 2.0 FR; cột `ref` là số hiệu câu gốc). Phần lớn câu tiếng Trung có bản dịch Việt
bắc cầu qua câu tiếng Anh. Trong file, `|` ngăn
các cụm, `[ ]` đánh dấu từ mà câu minh hoạ: `我|[喜欢]|吃|苹果。`

## Bài tập sinh ra thế nào

`ExerciseBuilder` sinh khoảng 59.000 bài: mỗi từ có câu chọn nghĩa, câu chọn từ và (tiếng Trung) câu chọn
pinyin; danh từ tiếng Trung có bài điền lượng từ; 24 bài đọc hiểu tự soạn (`bai-doc-*.json`); mỗi 5 từ một bài ghép cặp,
mỗi câu ví dụ thành điền từ, sắp xếp, nghe chép và luyện nói. Hai từ chung nét nghĩa không bao giờ
nằm chung một đề. Sinh lại thì ghi đè đúng bài cũ (cột `key`), nên sổ lỗi sai không mất gì; sửa nghĩa
ở màn hình duyệt thì bài tập của từ đó tự đổi theo.

`ExerciseSet` chọn bài cho từng người: từ đang học trước, rồi bài trong tầm cấp. Trong ngày mở lại
vẫn ra bộ đó, sang ngày thì đổi. Kiểm tra đầu vào chia đều 20 câu cho các cấp đã có nội dung, bài
đánh giá lấy đúng cấp của đề; mỗi lượt một đề khác.

## Lộ trình theo năng lực

- **Chặng**: `StagePlanner` chia từ của mỗi cấp thành chặng khoảng 50 từ (cột `words.stage`), gán lúc
  nhập và giữ nguyên về sau. Học hết chặng này mới sang chặng sau. Từ trong chặng chưa xếp theo
  chủ đề hay độ thông dụng.
- **Lên cấp**: `LevelPath::tryLevelUp()` chạy sau khi chấm thẻ, nộp bài đánh giá, dò từ và lưu cài đặt.
  Cần đủ hai ngưỡng trong Cài đặt: nhớ 80% từ của cấp (thẻ ở trạng thái `review`, hoặc đã dò là biết)
  và đạt 70% **bài cuối cấp** (20 câu, `exam_templates.is_final`). Từ chưa kịp học ở cấp cũ vẫn được
  dạy trước. Cấp sau chưa có từ vựng thì ở lại.
- **Dò từ cấp dưới** (`GapCheck`): xếp cấp coi mọi từ cấp dưới là đã biết; trang `gap-check` hỏi lại
  mỗi lượt 20 từ, sai thì vào hàng từ mới. Kết quả nằm ở `word_checks`, mỗi từ hỏi một lần.

## Thẻ ôn sinh ra thế nào

Nhập từ không tạo thẻ. `Modules\Review\Services\CardDeck` tạo dần cho từng người:

- Mỗi ngày mở đúng số **từ mới** trong Cài đặt, từ cấp hiện tại trở lên; đã học bao nhiêu
  thì trừ bấy nhiêu, tải lại trang không được thêm.
- Trong một chặng, từ đã duyệt nghĩa học trước, còn lại xáo cố định để khỏi học theo vần A, B, C.
- Từ mới chỉ có chiều nhìn chữ đoán nghĩa. Nhớ được rồi thì hôm sau mở thêm hai chiều
  (nhìn nghĩa đoán chữ, nghe đoán từ), tính vào phần ôn chứ không chiếm chỗ từ mới.

## Phiên bản

PHP 8.4 · Laravel 13 · Inertia 3 · React 19 · Vite 8 · Tailwind 4 · ts-fsrs 6 ·
nwidart/laravel-modules 13. `composer audit` và `npm audit` chạy trong CI, Dependabot
mở PR cập nhật hằng tuần.

## Sáu module

| Module | Trách nhiệm | Trang |
| --- | --- | --- |
| Core | Hôm nay, cài đặt, kiểm tra đầu vào, nguồn dữ liệu, đăng nhập | `today`, `roadmap`, `settings`, `placement`, `sources`, `/login` |
| Content | Từ mới, tra từ, ngữ pháp, duyệt nghĩa tiếng Việt | `learn`, `vocabulary`, `grammar`, `curate` |
| Practice | Bài tập, sổ lỗi sai | `practice`, `mistakes` |
| Review | Phiên học trong ngày theo lịch FSRS, dò từ cấp dưới | `review`, `gap-check` |
| Exam | Bài đánh giá theo cấp, thi thử HSK, báo cáo điểm | `exam`, `exam/{id}`, `exam/report/{id}`, `mock`, `mock/attempts/{id}` |
| Stats | Tiến độ, chuỗi ngày học | `stats` |

Mỗi module giữ trang React của mình ở `Modules/<Tên>/resources/js/pages`.
Tên trang Inertia là `<Module>/<Trang>`, ví dụ `Content/Curate`.

## Dữ liệu

Mỗi module giữ bảng của mình (`Modules/<Tên>/database/migrations`):

- **Content** — `levels`, `words`, `sentences`, `grammar_points`, `exercises`: nội dung dùng chung.
- **Review** — `cards`, `review_logs`: mỗi từ sinh nhiều thẻ theo chiều hỏi, mỗi chiều một lịch riêng.
- **Practice** — `mistakes`: đủ 3 lần đúng liên tiếp thì ra khỏi sổ.
- **Exam** — `exam_templates`, `exam_attempts`.
- **Core** — `user_settings` (trình độ và giới hạn thẻ riêng từng ngôn ngữ),
  `placement_attempts` (lịch sử các lượt kiểm tra đầu vào).

Nội dung tách hẳn khỏi tiến độ người học, nên nhập lại dữ liệu không làm mất lịch ôn.
Số liệu tiến độ (chuỗi ngày, tỷ lệ nhớ, 14 ngày gần nhất) **tính từ `review_logs`**,
không giữ bảng thống kê riêng — xem `Modules\Stats\Services\Progress`.

Controller trả thẳng props cho React; phía React không còn dữ liệu mẫu nào.
Chiều ngược lại có ba điểm ghi:

| Việc | Đường dẫn |
| --- | --- |
| Chấm một thẻ (ts-fsrs tính lịch ở máy, Laravel lưu trạng thái + lịch sử) | `POST /:lang/review/{card}` |
| Báo sai nghĩa ngay trên thẻ (từ lên đầu hàng chờ duyệt) | `POST /:lang/words/{word}/report` |
| Duyệt nghĩa tiếng Việt, một từ / cả loạt | `PATCH /:lang/curate/{word}`, `POST /:lang/curate/approve` |
| Chữa một câu trong sổ lỗi sai | `PATCH /:lang/mistakes/{mistake}` |
| Làm sai một câu bài tập (câu đó vào sổ lỗi sai) | `POST /:lang/practice/{exercise}/wrong` |
| Nộp bài kiểm tra đầu vào / tự chọn cấp | `POST /:lang/placement`, `PATCH /:lang/placement/level` |
| Nộp bài đánh giá | `POST /:lang/exam/{template}` |
| Dò từ cấp dưới | `POST /:lang/gap-check` |
| Lưu cài đặt, đổi mật khẩu | `PATCH /:lang/settings`, `PATCH /:lang/password` |

Server tự đọc nội dung câu hỏi và đáp án đúng từ cơ sở dữ liệu khi chấm, nên trình duyệt chỉ
gửi lựa chọn của người học — không gửi (và không thể khai man) đề bài.

Seeder nạp từ `Modules/Content/database/seeders/data/seed.json` — bản xuất của bộ dữ liệu
mẫu cũ (`node --experimental-strip-types scripts/export-seed.ts` dựng lại file đó từ
fixtures của test). Nhập dữ liệu thật về sau thì viết lệnh nhập riêng trong module Content.

## Chế độ chuyển ngôn ngữ

Ngôn ngữ đang học nằm trong đường dẫn: `/zh/...` tiếng Trung, `/en/...` tiếng Anh.
`SetLearningLanguage` (alias `lang`) đọc đoạn đó, đoạn lạ thì nắn về mặc định mà vẫn giữ
nguyên trang đang xem (`/fr/review` → `/zh/review`). `HandleInertiaRequests` chia sẻ `lang`
xuống React; `src/lib/language.tsx` là chỗ duy nhất cả cây đọc giá trị này.

Bấm chip `中文 / English` ở header thì giữ nguyên trang đang xem, đổi màu nhấn (đỏ ↔ xanh),
đổi nhãn phiên âm (Pinyin ↔ IPA) và nhớ lựa chọn vào `localStorage`.

## Cấu trúc

```
app/Http/Middleware/   HandleInertiaRequests, SetLearningLanguage
Modules/<Tên>/
  app/Http/Controllers/  controller trả Inertia::render
  routes/web.php         route có tiền tố {lang}
  resources/js/pages/     trang React của module
Modules/<Tên>/
  app/Models/            model Eloquent của module
  database/migrations/   bảng của module
  database/seeders/      dữ liệu khởi đầu
resources/
  js/app.tsx           điểm vào Inertia, tự dò trang của mọi module
  js/shared/           mã dùng chung, bí danh '@'
    lib/      language, fsrs (ts-fsrs), pinyin, dictation, pronunciation,
              recognition, speech, levels, pwa, i18n, types
    components/ ui/, layout/, learn/
  js/tests/            112 test; fixtures.ts là dữ liệu mẫu cho test,
                       props.ts dựng props y như controller trả về
                       (bí danh '~' trỏ gốc dự án để nạp trang của module)
  views/app.blade.php  vỏ HTML
public/                manifest.webmanifest, sw.js, icon*.svg, hanzi/ (dữ liệu nét)
scripts/export-seed.ts xuất fixtures ra JSON cho seeder
app/Console/Commands/  hanzi:strokes — chép dữ liệu nét của riêng chữ đang dùng
tests/Feature/         test điều hướng và kiểm trang Inertia có file thật
```

## Dạng bài tập

Đã chạy được: flashcard (3 chiều hỏi), trắc nghiệm, ghép cặp, điền từ, sắp xếp câu,
gõ đáp án (pinyin kiểu số `ni3hao3` → `nǐhǎo`), nghe và chép, đọc hiểu, luyện nói.

**Nghe và chép** đọc câu lên bằng giọng trình duyệt, không lộ chữ cho tới khi chấm; có nút
nghe chậm. Chấm xong chỉ thẳng chỗ sai: tiếng Trung so từng chữ Hán, tiếng Anh so từng từ,
thiếu dấu câu không tính là sai (`lib/dictation.ts`).

**Đọc hiểu** giữ bài đọc trên màn hình suốt lúc trả lời, giấu bản dịch tiếng Việt cho tới khi
bấm xem, từ khó nằm trong bảng tra riêng. Sai một câu thì cả bài không tính là đúng.

**Luyện nói** đọc mẫu rồi nghe lại bằng Web Speech API và so chữ nghe được với câu mẫu
(`lib/pronunciation.ts`). Chỉ đo "nói có ra đúng chữ không", không đo thanh điệu — máy nhận
dạng của trình duyệt không cho dữ liệu đó. Vì vậy phần này **không tính vào điểm phiên học**,
cần mạng, và chỉ chạy trên Chrome máy tính hoặc Android.

**Thứ tự nét chữ Hán** nằm ở trang Từ vựng: bấm “Nét chữ” để xem từng chữ chạy nét, chạy vòng,
hoặc tự viết thử. Dữ liệu nét lấy từ `public/hanzi` chứ không gọi CDN, nên offline vẫn xem được.
Phần viết thử chưa chấm nét và chưa vào lịch ôn — chờ bạn chốt câu B4.

## Duyệt nghĩa tiếng Việt

`/:lang/curate` — nghĩa máy dịch vào thẳng đây chờ người đọc lại. Làm hết bằng bàn phím:

| Phím | Việc |
| --- | --- |
| `↑` `↓` hoặc `j` `k` | đổi dòng |
| `Enter` | mở ô sửa; `Enter` lần nữa để lưu và duyệt luôn |
| `Esc` | bỏ sửa, giữ nghĩa cũ |
| `D` | duyệt, giữ nguyên nghĩa |
| `U` | bỏ duyệt |
| `/` | nhảy về ô tìm kiếm |

Mặc định chỉ hiện từ chưa duyệt nên duyệt xong dòng tự rời danh sách. Route đi qua Gate
`curate` (khai ở `CoreServiceProvider`): hai người dùng, không phân quyền admin, nên ai
đăng nhập được thì duyệt được.

## Trình độ

Không nhắm kỳ thi nào, nên không có đếm ngược ngày thi. Trình độ hiện tại do **bài kiểm tra
đầu vào** đặt: 20 câu do server dựng và chấm (`Modules\Core\Services\Placement`), cấp kết
luận là cấp cao nhất mà người học đúng từ 60% số câu trở lên, ghi vào `user_settings.level_ids`.
Làm lại lúc nào cũng được, mỗi lượt một dòng trong `placement_attempts`; không đồng ý với cấp
được xếp thì tự chọn cấp khác. Module Exam giữ lại dưới dạng **bài đánh giá** theo cấp, làm
khi nào muốn: server dựng đề (`ExamPaper`), chấm, lưu `exam_attempts` rồi mở báo cáo lượt đó.

## Thi thử HSK

`/zh/mock` — đề HSK 3–6 theo ma trận HSK 3.0. Số câu, số phút và cách chia phần nằm ở một chỗ:
`Modules\Exam\Services\HskBlueprint`. Mỗi kỹ năng 100 điểm; đạt khi tổng từ 180/300 và mỗi kỹ năng
từ 60. Kết quả thi thử không tính vào việc lên cấp.

- Giờ thi do server giữ. Bài lưu dần sau mỗi lần trả lời, nên tải lại trang vẫn làm tiếp được; quá
  giờ thì tự nộp phần đã lưu.
- Câu trắc nghiệm và câu gõ chữ Hán máy chấm. Đặt câu và viết đoạn thì tự chấm theo bài mẫu, chấm
  xong mới có kết quả đạt hay chưa.
- Đáp án không gửi xuống trình duyệt trong lúc thi. Riêng câu nghe không có file âm thanh thì lời
  thoại phải gửi xuống để trình duyệt đọc.

### Nhập đề

```bash
php artisan hoc:nhap-de --mau=HSK4        # tạo de-hsk4.json, đủ khung 76 câu để điền
php artisan hoc:nhap-de duong/dan/de.json # kiểm tra rồi nhập; sai thì báo hết lỗi, không ghi gì
```

Âm thanh (`mp3`, `m4a`, `ogg`, `wav`) và tranh (`jpg`, `png`, `webp`) để cùng thư mục với file đề, trong
file chỉ ghi tên. Lệnh chép chúng sang `public/de-thi/<slug>`. Nhập lại cùng `slug` là ghi đè đề, lượt
thi cũ giữ nguyên.

Mỗi phần (`L1`, `R2`, `W1`…) là một danh sách nhóm, mỗi nhóm có `items` là các câu:

| Trường | Đặt ở | Ý nghĩa |
| --- | --- | --- |
| `audio` | đề, nhóm, câu | file nghe; đặt ở đề là một băng cho cả phần nghe |
| `script` | nhóm, câu | lời thoại `[{ "who": "男", "text": "…" }]`, máy đọc khi không có `audio` |
| `passage` | nhóm, câu | bài đọc; `{1}` là chỗ trống của câu thứ nhất trong nhóm |
| `image` | nhóm, câu, lựa chọn | tranh |
| `options` | nhóm, câu | lựa chọn, là chữ hoặc `{ "image": "a.jpg" }`; đặt ở nhóm là dùng chung |
| `answer` | câu | chữ cái `"B"`; câu viết chữ Hán thì là danh sách `["天"]` |
| `sample`, `explain` | câu | bài mẫu cho câu viết, lời giải thích |

Thêm `"sample": true` ở đầu file nếu đề chưa đủ số câu. Bốn đề mẫu ở
`Modules/Exam/database/data/de-mau-hsk*.json` có đủ mọi dạng để xem cách viết.

## PWA

- `public/manifest.webmanifest`: cài ra màn hình chính, chạy standalone, có lối tắt thẳng
  vào phiên ôn từng ngôn ngữ.
- `public/sw.js`: viết tay, không thêm thư viện. Laravel dựng HTML riêng cho từng đường dẫn
  nên không còn một `index.html` làm vỏ: điều hướng thử mạng trước, hỏng thì trả lại đúng
  trang đó trong cache, không có thì trả trang “Hôm nay” đã lưu, cuối cùng mới tới trang báo
  mất mạng. File trong `/build/` lấy cache trước vì tên có vân tay. Đổi `SHELL_VERSION` để ép
  mọi máy tải lại vỏ app.
- Chỉ đăng ký ở bản build thật (`lib/pwa.ts`), nên `npm run dev` không dính cache cũ.
- Mất mạng thì có dải nhắc ở đầu trang (`OfflineBanner`).
- Icon có cả SVG lẫn PNG (180 cho iOS, 192 và 512 cho Android).

## Font

Noto Serif SC nhúng sẵn trong bản build (`@fontsource/noto-serif-sc`, hai độ đậm 400 và 600,
chỉ subset chữ Hán giản thể). Không gọi Google Fonts, nên mở offline vẫn đúng mặt chữ.

## Còn lại

- **Duyệt nghĩa**: gần 2.800 từ còn là bản dịch nháp. Nên duyệt 100 từ đầu ở `/:lang/curate`.
- **Bài đầu vào và bài cuối cấp** mới đo từ vựng, chưa đo nghe, đọc hay ngữ pháp.
- **Bài đọc hiểu** mới có một bài mỗi ngôn ngữ.
- **Xếp cấp** cao nhất mới tới HSK 2 và A2, vì các cấp trên chưa có từ vựng.
- **Quên mật khẩu** không có luồng email — hai người dùng thì đặt lại bằng lệnh là đủ.
- **Luyện nói và gõ đáp án** chưa gắn vào sổ lỗi sai (nhận dạng giọng nói còn phập phù nên
  cố ý không tính điểm).
- Dev vẫn chạy SQLite; chuyển MySQL khi bật Laragon.
