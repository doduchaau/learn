/** Hai ngôn ngữ đang học. Tiếng Việt luôn là ngôn ngữ giải thích, không nằm ở đây. */
export type Lang = 'zh' | 'en';

export type ExerciseType =
  | 'flashcard'
  | 'multiple_choice'
  | 'matching'
  | 'fill_blank'
  | 'sentence_order'
  | 'typing'
  | 'dictation'
  | 'reading'
  | 'speaking';

/** Chiều hỏi của một thẻ ôn — mỗi chiều có lịch FSRS riêng. */
export type CardDirection = 'recognize' | 'recall' | 'listen';

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface Level {
  id: number;
  language: Lang;
  code: string;
  label: string;
  order: number;
  vocabTotal: number;
  charTotal?: number;
}

export interface WordExtraZh {
  pinyin: string;
  traditional?: string;
  radical?: string;
  strokes?: number;
}

export interface WordExtraEn {
  ipa: string;
  pos?: string;
  inflections?: string[];
}

export interface Word {
  id: number;
  language: Lang;
  levelId: number;
  term: string;
  /** pinyin (zh) hoặc IPA (en) — hiển thị dưới mặt chữ. */
  reading: string;
  meaningVi: string;
  meaningEn?: string;
  topic?: string;
  extra?: Partial<WordExtraZh & WordExtraEn>;
  source?: string;
  /** null = nghĩa tiếng Việt dịch nháp, chưa ai duyệt. */
  reviewedAt?: string | null;
  /** Người học báo nghĩa sai, chờ đọc lại. */
  reported?: boolean;
}

export interface Sentence {
  id: number;
  language: Lang;
  levelId: number;
  text: string;
  reading?: string;
  translationVi: string;
  wordId?: number;
  source?: string;
}

export interface GrammarPoint {
  id: number;
  language: Lang;
  levelId: number;
  title: string;
  explanationVi: string;
  examples: { text: string; reading?: string; translationVi: string }[];
}

export interface Card {
  id: number;
  userId: number;
  language: Lang;
  wordId: number;
  direction: CardDirection;
  state: 'new' | 'learning' | 'review' | 'relearning';
  stability: number;
  difficulty: number;
  dueAt: string;
  reps: number;
  lapses: number;
}

export interface MultipleChoicePayload {
  /** Hỏi gì: từ (cho nghĩa) hay phiên âm (cho chữ). Bỏ trống là hỏi nghĩa. */
  ask?: 'term' | 'reading';
  prompt: string;
  promptReading?: string;
  options: string[];
  answerIndex: number;
  hintVi?: string;
}

export interface MatchingPayload {
  left: { id: string; text: string; reading?: string }[];
  right: { id: string; text: string }[];
}

export interface FillBlankPayload {
  sentence: string;
  reading?: string;
  translationVi: string;
  blankIndex: number;
  options: string[];
  answerIndex: number;
}

export interface SentenceOrderPayload {
  tokens: string[];
  answer: string[];
  translationVi: string;
}

export interface DictationPayload {
  /** Câu hoặc từ sẽ đọc lên. Người học nghe rồi chép lại. */
  text: string;
  reading?: string;
  translationVi: string;
  /** Gợi ý tiếng Việt hiện trước khi nghe, để biết đại ý. */
  hintVi?: string;
}

export interface ReadingQuestion {
  prompt: string;
  options: string[];
  answerIndex: number;
}

export interface ReadingPayload {
  title: string;
  passage: string;
  reading?: string;
  translationVi: string;
  questions: ReadingQuestion[];
  /** Từ khó trong bài, mở ra xem khi bí. */
  glossary?: { term: string; meaningVi: string }[];
}

export interface SpeakingPayload {
  /** Câu cần nói. Máy đọc mẫu rồi nghe lại người học. */
  text: string;
  reading?: string;
  translationVi: string;
}

export type ExercisePayload =
  | ({ type: 'multiple_choice' } & MultipleChoicePayload)
  | ({ type: 'matching' } & MatchingPayload)
  | ({ type: 'fill_blank' } & FillBlankPayload)
  | ({ type: 'sentence_order' } & SentenceOrderPayload)
  | ({ type: 'dictation' } & DictationPayload)
  | ({ type: 'reading' } & ReadingPayload)
  | ({ type: 'speaking' } & SpeakingPayload);

/** Một câu trong đề đánh giá: bài tập kèm phần thi mà server đã xếp. */
export interface ExamQuestion extends Exercise {
  position: number;
  sectionKey: string;
  sectionLabel: string;
}

export interface Exercise {
  id: number;
  language: Lang;
  levelId: number;
  payload: ExercisePayload;
}

export interface Mistake {
  id: number;
  language: Lang;
  exerciseId: number;
  prompt: string;
  yourAnswer: string;
  correctAnswer: string;
  correctStreak: number;
  lastWrongAt: string;
}

export interface ExamSection {
  key: string;
  label: string;
  questionCount: number;
  durationMin: number;
}

export interface ExamTemplate {
  id: number;
  language: Lang;
  name: string;
  levelCode: string;
  sections: ExamSection[];
  durationMin: number;
  passScore: number;
  totalScore: number;
  /** Bài cuối cấp: đạt thì được tính để lên cấp. */
  isFinal?: boolean;
}

export interface ExamAttempt {
  id: number;
  templateId: number;
  templateName: string;
  language: Lang;
  score: number;
  totalScore: number;
  passed: boolean;
  finishedAt: string;
  bySection: { key: string; label: string; correct: number; total: number }[];
}

export interface DailyStat {
  date: string;
  newCount: number;
  reviewCount: number;
  correctRate: number;
  minutes: number;
}

export interface LanguageProgress {
  language: Lang;
  currentLevelCode: string;
  dueCount: number;
  newAvailable: number;
  learnedWords: number;
  totalWords: number;
  streakDays: number;
  retention: number;
  minutesToday: number;
  mistakeCount: number;
}

/** Một lượt làm bài kiểm tra đầu vào (Modules/Core PlacementAttempt). */
export interface PlacementAttempt {
  id: number;
  language: Lang;
  levelId: number | null;
  levelLabel: string | null;
  correct: number;
  total: number;
  byLevel: { levelId: number; code: string; correct: number; total: number }[];
  skipped: boolean;
  finishedAt: string;
}

/** Tóm tắt cấp đang học (Modules/Stats Roadmap::summary). */
export interface PathSummary {
  /** Đã làm bài đầu vào hoặc tự chọn cấp. */
  placed: boolean;
  levelLabel: string;
  remembered: number;
  total: number;
  /** Phải nhớ bao nhiêu từ thì đủ lên cấp. */
  needed: number;
  examId: number | null;
  examBest: number | null;
  examPassed: boolean;
  nextLabel: string | null;
  nextReady: boolean;
  /** Số từ cấp dưới chưa dò. */
  gapRemaining: number;
  /** Cấp vừa lên trong 7 ngày qua. */
  levelUp: string | null;
}

export interface RoadmapStage {
  number: number;
  total: number;
  unseen: number;
  remembered: number;
  sample: string[];
  finishOn: string | null;
}

export interface Roadmap extends PathSummary {
  masteryThreshold: number;
  examThreshold: number;
  newPerDay: number;
  lowerFirst: number;
  levels: { id: number; label: string; total: number; remembered: number; status: 'below' | 'current' | 'ahead' | 'empty' }[];
  stages: RoadmapStage[];
}

export interface UserSettings {
  /** Trình độ từng ngôn ngữ, do bài kiểm tra đầu vào đặt. */
  levelIds: Partial<Record<Lang, number>>;
  newPerDay: Record<Lang, number>;
  reviewCap: Record<Lang, number>;
  masteryThreshold: number;
  examThreshold: number;
  ttsEnabled: boolean;
  showPinyinFirst: boolean;
  theme: 'light' | 'dark' | 'system';
}

/* ---------- Thi thử theo cấu trúc HSK ---------- */

export type MockSkill = 'listening' | 'reading' | 'writing';

/** Lời thoại, âm thanh, tranh, bài đọc: đặt ở nhóm câu hoặc ở từng câu. */
export interface MockStimulus {
  script?: { who?: string; text: string }[];
  audio?: string;
  image?: string;
  emoji?: string;
  passage?: string;
}

export interface MockOption {
  text?: string;
  image?: string;
  emoji?: string;
  passage?: string;
}

export interface MockItem extends MockStimulus {
  no: number;
  prompt?: string;
  options?: MockOption[];
  /** Ba trường dưới chỉ có sau khi nộp bài. */
  answer?: number | string[];
  sample?: string;
  explain?: string;
}

export interface MockGroup extends MockStimulus {
  /** Danh sách lựa chọn dùng chung cho cả nhóm. */
  options?: MockOption[];
  items: MockItem[];
}

export interface MockPart {
  key: string;
  skill: MockSkill;
  label: string;
  kind: 'choice' | 'hanzi' | 'sentence' | 'essay';
  points: number | null;
  minChars: number | null;
  groups: MockGroup[];
}

export interface MockContent {
  audio?: string;
  parts: MockPart[];
}

export interface MockExam {
  id: number;
  levelCode: string;
  title: string;
  source: string | null;
  isSample: boolean;
  durationMin: number;
  questionCount: number;
  mediaBase: string;
}

export interface MockStructure {
  level: string;
  durationMin: number;
  questionCount: number;
  skills: { key: MockSkill; label: string; parts: { key: string; label: string; count: number }[] }[];
}

export interface MockAttempt {
  id: number;
  examId: number;
  title: string;
  levelCode: string;
  isSample: boolean;
  scores: Record<MockSkill, number>;
  total: number;
  /** null: còn bài viết chưa tự chấm. */
  passed: boolean | null;
  finishedAt: string;
  waiting: number[];
}

export type MockAnswers = Record<number, number | string>;
