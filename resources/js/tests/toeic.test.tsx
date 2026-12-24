import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ToeicRunner from '~/Modules/Exam/resources/js/pages/ToeicRunner';
import ToeicReport from '~/Modules/Exam/resources/js/pages/ToeicReport';
import MockExams from '~/Modules/Exam/resources/js/pages/MockExams';
import { pickVoice } from '@/lib/examVoice';
import type { MockAttempt, MockContent, MockExam } from '@/lib/types';
import { inertia } from './inertia';
import { renderAt } from './render';

const exam: MockExam = {
  id: 3, levelCode: 'TOEIC-LR', title: 'Đề ETS', source: 'ETS', isSample: false,
  durationMin: 120, questionCount: 3, mediaBase: '/en/mock/media/ets/',
};
const base = { points: null, minChars: null };
const abc = ['A', 'B', 'C'].map((text) => ({ text }));

const lr: MockContent = {
  exam: 'toeic',
  parts: [
    { ...base, key: 'L2', skill: 'listening', label: 'Part 2', kind: 'choice', groups: [
      { items: [{ no: 1, options: abc, script: [{ who: 'W-Br', text: 'Where is it?', pause: 5 }] }] },
      { items: [{ no: 2, options: abc, script: [{ who: 'M-Cn', text: 'Who is he?', pause: 5 }] }] },
    ] },
    { ...base, key: 'R5', skill: 'reading', label: 'Part 5', kind: 'choice', groups: [
      { items: [{ no: 3, prompt: 'He ______ here.', options: [{ text: 'work' }, { text: 'works' }] }] },
    ] },
  ],
};

const sw: MockContent = {
  exam: 'toeic',
  parts: [
    { ...base, key: 'S1', skill: 'speaking', label: 'Đọc to', kind: 'speech', scale: 3, criteria: ['Phát âm', 'Ngữ điệu'], prep: 45, respond: [45], groups: [{ items: [{ no: 1, prompt: 'Read.', passage: 'Hello there.' }] }] },
    { ...base, key: 'W2', skill: 'writing', label: 'Trả lời thư', kind: 'essay', scale: 4, limit: 600, groups: [{ items: [{ no: 17, prompt: 'Reply.' }] }] },
    { ...base, key: 'W3', skill: 'writing', label: 'Bài luận', kind: 'essay', scale: 5, limit: 1800, minWords: 300, groups: [{ items: [{ no: 19, prompt: 'Essay.' }] }] },
  ],
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(window.speechSynthesis.speak).mockImplementation((u) => { window.setTimeout(() => u.onend?.({} as SpeechSynthesisEvent), 100); });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const room = (content: MockContent, recorded: number[] = []) => renderAt('/en/mock/attempts/9',
  <ToeicRunner attemptId={9} exam={exam} content={content} answers={{}} recorded={recorded} secondsLeft={7800} />);

describe('Phòng thi TOEIC Nghe – Đọc', () => {
  it('băng chạy một mạch qua từng câu rồi tự sang phần Đọc 75 phút, không quay lại được', () => {
    room(lr);
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu phần Nghe' }));
    fireEvent.click(screen.getByRole('button', { name: 'Câu 1: C' }));
    expect(screen.queryByText(/Where is it/)).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(5200); });
    expect(screen.getByRole('button', { name: 'Câu 2: A' })).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(5200); });
    expect(screen.getByText('Phần Đọc còn 75:00')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tới câu 1/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /works/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nộp ngay' }));
    expect(inertia.requests.at(-1)).toMatchObject({ method: 'post', href: '/en/mock/attempts/9', data: { answers: { 1: 2, 3: 1 } } });
  });

  it('tải lại trang thì nghe tiếp từ câu đang dở', () => {
    const view = room(lr);
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu phần Nghe' }));
    act(() => { vi.advanceTimersByTime(5200); });
    view.unmount();
    room(lr);
    fireEvent.click(screen.getByRole('button', { name: 'Nghe tiếp' }));
    expect(screen.getByText('Đang nghe câu 2')).toBeInTheDocument();
  });
});

describe('Phòng thi TOEIC có mp3 cho từng câu, từng nhóm', () => {
  const cut = structuredClone(lr);
  cut.parts[0].groups = [
    { items: [{ no: 1, options: abc, audio: 'cau-1.mp3' }] },
    { audio: 'nhom 2.mp3', items: [{ no: 2, options: abc }, { no: 3, options: abc }] },
    { items: [{ no: 4, options: abc, audio: 'cau-4.mp3' }, { no: 5, options: abc, script: [{ who: 'M-Cn', text: 'Who is he?', pause: 5 }] }] },
  ];
  cut.parts[1].groups[0].items[0].no = 6;

  const tape = () => screen.getByLabelText<HTMLAudioElement>('Băng nghe');
  const begin = (name = 'Bắt đầu phần Nghe') => fireEvent.click(screen.getByRole('button', { name }));

  it('phát lần lượt từng đoạn, đoạn thiếu file thì máy đọc, hết thì sang phần Đọc', () => {
    room(cut);
    begin();
    expect(tape()).toHaveAttribute('src', '/en/mock/media/ets/cau-1.mp3');
    fireEvent.ended(tape());
    expect(tape()).toHaveAttribute('src', '/en/mock/media/ets/nhom%202.mp3');
    expect(screen.getByText('Đang nghe câu 2–3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Câu 3: A' })).toBeInTheDocument();
    fireEvent.ended(tape());
    expect(tape()).toHaveAttribute('src', '/en/mock/media/ets/cau-4.mp3');
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
    fireEvent.ended(tape());
    expect(screen.queryByLabelText('Băng nghe')).not.toBeInTheDocument();
    expect(window.speechSynthesis.speak).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(5200); });
    expect(screen.getByText('Phần Đọc còn 75:00')).toBeInTheDocument();
  });

  it('đang nghe mà trả lời hay lật trang thì băng không bị phát lại', () => {
    room(cut);
    begin();
    const first = tape();
    fireEvent.click(screen.getByRole('button', { name: 'Câu 1: B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(tape()).toBe(first);
    expect(screen.getByText('Đang nghe câu 1')).toBeInTheDocument();
  });

  it('tải lại trang thì nghe tiếp đúng đoạn, đúng giây; đoạn sau bắt đầu từ 0', () => {
    const view = room(cut);
    begin();
    fireEvent.ended(tape());
    tape().currentTime = 12;
    fireEvent.timeUpdate(tape());
    view.unmount();
    room(cut);
    begin('Nghe tiếp');
    expect(tape()).toHaveAttribute('src', '/en/mock/media/ets/nhom%202.mp3');
    fireEvent.loadedMetadata(tape());
    expect(tape().currentTime).toBe(12);
    fireEvent.ended(tape());
    fireEvent.loadedMetadata(tape());
    expect(tape().currentTime).toBe(0);
  });

  it('file hỏng thì báo lỗi, cho thử lại hoặc bỏ qua chứ không đứng im', () => {
    room(cut);
    begin();
    const failed = tape();
    fireEvent.error(failed);
    fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Thử lại' }));
    expect(tape()).not.toBe(failed);
    expect(tape()).toHaveAttribute('src', '/en/mock/media/ets/cau-1.mp3');
    fireEvent.error(tape());
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua đoạn này' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(tape()).toHaveAttribute('src', '/en/mock/media/ets/nhom%202.mp3');
  });
});

describe('Phòng thi TOEIC Nói – Viết', () => {
  it('ghi âm đúng giờ, gửi lên server rồi mới sang phần Viết', async () => {
    const upload = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', upload);
    vi.stubGlobal('MediaRecorder', class {
      state = 'inactive'; mimeType = 'audio/webm'; ondataavailable?: (e: { data: Blob }) => void; onstop?: () => void;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['x']) }); this.onstop?.(); }
    });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) } });

    room(sw);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Bật micro và bắt đầu' })); });
    await act(async () => { await vi.advanceTimersByTimeAsync(10); });
    expect(screen.getByRole('status')).toHaveTextContent('Chuẩn bị');
    await act(async () => { await vi.advanceTimersByTimeAsync(45_000); });
    expect(screen.getByRole('status')).toHaveTextContent('Đang ghi âm');
    expect(upload).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(45_000); });
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload.mock.calls[0][0]).toBe('/en/mock/attempts/9/recordings/1');
    expect(screen.getByRole('button', { name: 'Bắt đầu phần Viết' })).toBeInTheDocument();
  });

  it('hết giờ một thư thì sang bài luận, hết giờ bài luận thì nộp', () => {
    room(sw, [1]);
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu phần Viết' }));
    fireEvent.change(screen.getByLabelText('Bài viết cho câu 6'), { target: { value: 'Dear committee, hello.' } });
    expect(screen.getByText('3 từ')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(600_500); });
    expect(screen.getByLabelText('Bài viết cho câu 8')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1_800_500); });
    expect(inertia.requests.filter((r) => r.method === 'post')).toEqual([
      expect.objectContaining({ data: { answers: { 17: 'Dear committee, hello.' } } }),
    ]);
  });
});

const attempt: MockAttempt = {
  id: 9, examId: 3, title: 'Đề ETS', levelCode: 'TOEIC-LR', isSample: false,
  scores: { listening: 420, reading: 300 }, total: 720, passed: null, finishedAt: '2026-12-23', waiting: [],
};

describe('Bảng điểm TOEIC', () => {
  it('hiện điểm trên 990 kèm khoảng ước lượng và đáp án câu sai', () => {
    const graded = structuredClone(lr);
    graded.parts[0].groups[0].items[0].answer = 0;
    graded.parts[0].groups[1].items[0].answer = 1;
    graded.parts[1].groups[0].items[0].answer = 1;
    renderAt('/en/mock/attempts/9/report', (
      <ToeicReport
        attempt={attempt} exam={exam} content={graded} answers={{ 1: 0, 2: 0, 3: 0 }} ratings={{}} rubrics={{}}
        skills={{ listening: 'Nghe', reading: 'Đọc', speaking: 'Nói', writing: 'Viết' }} correct={{ 1: true, 2: false, 3: false }}
        summary={{
          listening: { earned: 80, possible: 100, max: 495, low: 395, high: 445, level: 'CEFR B2' },
          reading: { earned: 70, possible: 100, max: 495, low: 275, high: 325, level: 'CEFR B1' },
        }}
      />
    ));
    expect(screen.getByText('720')).toBeInTheDocument();
    expect(screen.getByText('Đúng 80/100 câu · khoảng 395–445 · CEFR B2')).toBeInTheDocument();
    expect(screen.getByText('B. works')).toBeInTheDocument();
    expect(screen.queryByText('Where is it?')).not.toBeInTheDocument();
    expect(screen.getByText('Who is he?')).toBeInTheDocument();
  });

  it('câu chỉ có mp3, không có lời thoại, vẫn nghe lại được; băng của nhóm chỉ hiện một lần', () => {
    const graded = structuredClone(lr);
    graded.parts[0].groups = [
      { items: [{ no: 1, options: abc, answer: 0, audio: 'cau-1.mp3' }] },
      { audio: 'nhom-2.mp3', items: [{ no: 2, options: abc, answer: 1 }] },
    ];
    renderAt('/en/mock/attempts/9/report', (
      <ToeicReport
        attempt={attempt} exam={exam} content={graded} answers={{}} ratings={{}} rubrics={{}}
        skills={{ listening: 'Nghe', reading: 'Đọc', speaking: 'Nói', writing: 'Viết' }} correct={{ 1: false, 2: false, 3: true }}
        summary={{ listening: { earned: 0, possible: 100, max: 495, low: 5, high: 30, level: 'CEFR A1' } }}
      />
    ));
    expect(screen.getAllByRole('button', { name: /nghe/i })).toHaveLength(2);
  });

  it('câu đọc to phải chấm đủ hai tiêu chí mới lưu được', () => {
    renderAt('/en/mock/attempts/9/report', (
      <ToeicReport
        attempt={{ ...attempt, levelCode: 'TOEIC-SW', scores: { speaking: 0, writing: 0 }, waiting: [1] }} exam={exam} content={sw}
        answers={{ 1: 'ghi-am' }} ratings={{}} rubrics={{ S1: { 3: 'Rất dễ hiểu' } }} correct={{}}
        skills={{ listening: 'Nghe', reading: 'Đọc', speaking: 'Nói', writing: 'Viết' }}
        summary={{ speaking: { earned: 0, possible: 6, max: 200, low: null, high: null, level: 'Bậc 1/8' } }}
      />
    ));
    const save = screen.getByRole('button', { name: 'Lưu điểm tự chấm' });
    fireEvent.click(within(screen.getByRole('group', { name: 'Chấm câu 1: Phát âm' })).getByRole('button', { name: '3' }));
    expect(save).toBeDisabled();
    fireEvent.click(within(screen.getByRole('group', { name: 'Chấm câu 1: Ngữ điệu' })).getByRole('button', { name: '2' }));
    fireEvent.click(save);
    expect(inertia.requests.at(-1)).toMatchObject({ method: 'patch', data: { scores: { 1: [3, 2] } } });
  });

  it('danh sách lần thi ghi đúng thang điểm của từng bài', () => {
    renderAt('/en/mock', (
      <MockExams
        structures={[{ level: 'TOEIC-LR', durationMin: 120, questionCount: 200, skills: [] }]} pass={{ total: 180, skill: 60 }}
        exams={[exam]} running={[]} attempts={[attempt]}
      />
    ));
    expect(screen.getByText('720/990')).toBeInTheDocument();
    expect(screen.queryByText('Chờ chấm bài viết')).not.toBeInTheDocument();
  });
});

describe('Chọn giọng đọc', () => {
  const voice = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;
  const voices = [voice('Microsoft David', 'en-US'), voice('Microsoft Zira', 'en-US'), voice('Microsoft Sonia', 'en-GB'), voice('Microsoft William', 'en-AU')];

  it('đúng vùng và giới tính, thiếu thì lùi về giọng Mỹ', () => {
    expect(pickVoice('W-Br', voices)?.name).toBe('Microsoft Sonia');
    expect(pickVoice('M-Au', voices)?.name).toBe('Microsoft William');
    expect(pickVoice('M-Cn', voices)?.name).toBe('Microsoft David');
    expect(pickVoice('W-Am', voices)?.name).toBe('Microsoft Zira');
  });
});
