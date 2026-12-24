import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Callout } from '@/components/ui/Callout';
import { IconArrowUpRight, IconDatabase } from '@/components/ui/Icons';

const SOURCES = [
  { name: 'Đề cương HSK 3.0', use: 'Danh sách từ HSK 1–6', license: 'Tài liệu chính thức · chỉ dùng cá nhân', url: 'https://studycli.org/hsk/hsk-levels/' },
  { name: 'CC-CEDICT', use: 'Từ điển Trung–Anh, pinyin', license: 'CC BY-SA 4.0', url: 'https://cc-cedict.org/wiki/' },
  { name: 'complete-hsk-vocabulary', use: 'Từ HSK 3–6 xếp theo cấp, từ loại, lượng từ, độ thông dụng', license: 'MIT', url: 'https://github.com/drkameleon/complete-hsk-vocabulary' },
  { name: 'CVDICT', use: 'Nghĩa tiếng Việt của từ HSK 3–6, có rút gọn và sửa lại', license: 'CC BY-SA 4.0', url: 'https://github.com/ph0ngp/CVDICT' },
  { name: 'Wiktionary (bản trích kaikki.org)', use: 'Nghĩa tiếng Việt của từ B1–C2, có đối chiếu và sửa lại', license: 'CC BY-SA 4.0', url: 'https://kaikki.org/dictionary/' },
  { name: 'CEFR-J', use: 'Từ tiếng Anh A1–B2', license: 'Miễn phí, phải trích dẫn nguồn', url: 'https://github.com/openlanguageprofiles/olp-en-cefrj' },
  { name: 'ipa-dict', use: 'Phiên âm tiếng Anh (Anh–Mỹ)', license: 'MIT', url: 'https://github.com/open-dict-data/ipa-dict' },
  { name: 'Octanove Vocabulary Profile', use: 'Từ tiếng Anh C1–C2', license: 'CC BY-SA 4.0', url: 'https://github.com/openlanguageprofiles/olp-en-cefrj' },
  { name: 'ETS · TOEIC Listening & Reading', use: 'Đề thi thử TOEIC Nghe – Đọc 200 câu, đáp án và lời thoại (A Complete Practice Test developed by ETS)', license: '© 2017 ETS · chỉ dùng cá nhân', url: 'https://www.hau.gr/en-us/exams/support/individuals/educational-testing-service-ets/free-preparation-material' },
  { name: 'ETS · TOEIC 2026 (sách)', use: 'Mười đề thi thử TOEIC Nghe – Đọc kèm băng nghe, đáp án và lời thoại, lấy từ bản quét sách của chủ dự án', license: '© ETS · chỉ dùng cá nhân', url: 'https://www.ets.org/toeic.html' },
  { name: 'ETS · TOEIC Speaking & Writing', use: 'Đề thi thử TOEIC Nói – Viết và thang chấm, có tóm lược sang tiếng Việt', license: '© 2025 ETS · chỉ dùng cá nhân', url: 'https://www.ets.org/toeic/test-takers/prepare.html' },
  { name: 'Tatoeba', use: 'Câu ví dụ kèm bản dịch; mỗi câu ghi số hiệu câu gốc. Bài đọc hiểu, ngữ pháp và một phần câu ví dụ là tự soạn', license: 'CC BY 2.0 FR', url: 'https://tatoeba.org' },
  { name: 'Hanzi Writer', use: 'Dữ liệu thứ tự nét', license: 'Mã nguồn mở', url: 'https://hanziwriter.org' },
  { name: 'Web Speech API', use: 'Phát âm bằng giọng trình duyệt', license: 'Có sẵn trên thiết bị', url: 'https://developer.mozilla.org/docs/Web/API/Web_Speech_API' },
];

export default function Sources() {
  return (
    <>
      <PageHeader
        title="Nguồn dữ liệu"
        description="Web dùng riêng, phi thương mại. Trang này ghi rõ nguồn và giấy phép của từng phần dữ liệu."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {SOURCES.map((s) => (
          <Panel as="li" key={s.name} className="flex list-none flex-col justify-between gap-3 p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent focus-ring inline-flex items-center gap-1 rounded font-semibold hover:underline"
                >
                  <span>{s.name}</span>
                  <IconArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <IconDatabase className="h-4 w-4 shrink-0 text-soft" />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-soft">{s.use}</p>
            </div>
            <div>
              <Badge>{s.license}</Badge>
            </div>
          </Panel>
        ))}
      </ul>
      <Callout tone="info" className="mt-4">
        Nghĩa tiếng Việt là bản nháp, lấy từ từ điển mở hoặc dịch bằng AI, rồi duyệt dần trong lúc học. Từ chưa duyệt có nhãn{' '}
        <Badge tone="warn">Chưa duyệt</Badge>. Đề HSK tự soạn theo cấu trúc. Đề TOEIC là tài liệu mẫu miễn phí của ETS và bộ sách ETS 2026, lưu trên máy này và chỉ xem được khi đăng nhập.
      </Callout>
    </>
  );
}
