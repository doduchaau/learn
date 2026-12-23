import type { Lang, PathSummary, Roadmap } from '@/lib/types';
import {
  getWords, getLevels, getSentences, getGrammar, getExercises, getMistakes,
  getExamTemplates, getExamAttempts, getCards, progress, dailyStats, defaultSettings,
} from './fixtures';

/**
 * Dựng props đúng như controller Laravel trả về, nhưng lấy từ fixtures.
 * Mỗi hàm ở đây soi đúng một controller — controller đổi hình dạng props thì sửa ở đây.
 */
export const pathSummary: PathSummary = {
  placed: true, levelLabel: 'HSK 1', remembered: 120, total: 300, needed: 240,
  examId: 5, examBest: null, examPassed: false, nextLabel: 'HSK 2', nextReady: true,
  gapRemaining: 0, levelUp: null,
};

export const todayProps = (lang: Lang) => ({
  progress, levels: getLevels(lang), path: pathSummary,
  focus: { hard: 3, topics: [{ name: 'Du lịch', cards: 5 }, { name: 'IT', cards: 0 }] },
});

export const roadmapProps = (over: Partial<Roadmap> = {}) => ({
  roadmap: {
    ...pathSummary,
    masteryThreshold: 80, examThreshold: 70, newPerDay: 10, lowerFirst: 0,
    levels: [
      { id: 1, label: 'HSK 1', total: 300, remembered: 120, status: 'current' as const },
      { id: 2, label: 'HSK 2', total: 198, remembered: 0, status: 'ahead' as const },
      { id: 3, label: 'HSK 3', total: 0, remembered: 0, status: 'empty' as const },
    ],
    // Hai chặng đầu đã gặp hết, chặng 3 học dở.
    stages: [0, 0, 20, 50, 50, 50, 50].map((unseen, i) => ({
      number: i + 1, total: 50, unseen, remembered: 50 - unseen, sample: ['爱', '八'],
      finishOn: unseen ? '2027-01-05' : null,
    })),
    ...over,
  },
});

export const vocabularyProps = (lang: Lang) => ({
  words: getWords(lang), levels: getLevels(lang), total: getWords(lang).length, allCount: getWords(lang).length,
});

export const curateProps = (lang: Lang) => ({
  // Controller xếp từ chưa duyệt lên trước.
  words: [...getWords(lang)].sort((a, b) => Number(Boolean(a.reviewedAt)) - Number(Boolean(b.reviewedAt))),
  total: getWords(lang).length,
  allCount: getWords(lang).length,
  waiting: getWords(lang).filter((w) => !w.reviewedAt).length,
  pending: getWords(lang).filter((w) => !w.reviewedAt).length,
  levels: getLevels(lang),
});

export const grammarProps = (lang: Lang) => ({ grammar: getGrammar(lang), levels: getLevels(lang) });

export const learnProps = (lang: Lang) => ({
  words: getWords(lang).slice(0, defaultSettings.newPerDay[lang]),
  sentences: getSentences(lang),
  levels: getLevels(lang),
  newPerDay: defaultSettings.newPerDay[lang],
});

export const practiceProps = (lang: Lang) => ({ exercises: getExercises(lang), typingWords: getWords(lang) });

export const mistakesProps = (lang: Lang) => ({ mistakes: getMistakes(lang) });

export const reviewProps = (lang: Lang) => ({
  dueCards: getCards(lang).filter((c) => c.state !== 'new'),
  newCards: getCards(lang).filter((c) => c.state === 'new'),
  words: getWords(lang),
  exercises: getExercises(lang),
  mistakes: getMistakes(lang),
});

export const examProps = (lang: Lang) => ({
  templates: getExamTemplates(lang),
  attempts: getExamAttempts(lang),
});

export const examRunnerProps = (lang: Lang) => {
  const template = getExamTemplates(lang)[0];
  const pool = getExercises(lang).filter((e) => e.payload.type === 'multiple_choice');
  // Server chia 10 câu cho các phần theo tỷ lệ đã khai; ở đây dựng lại cho gọn.
  const sections = template.sections;
  const questions = Array.from({ length: 10 }, (_, i) => {
    const section = sections[Math.min(sections.length - 1, Math.floor((i / 10) * sections.length))];
    return {
      ...pool[i % pool.length],
      position: i,
      sectionKey: section.key,
      sectionLabel: section.label,
    };
  });

  return { template, questions };
};

export const examReportProps = (lang: Lang) => ({ attempt: getExamAttempts(lang)[0] });

export const statsProps = (lang: Lang) => ({
  stats: dailyStats[lang],
  progress,
  levels: getLevels(lang),
});

export const settingsProps = () => ({ settings: defaultSettings, levelLabels: { zh: 'HSK 1', en: null } });

export const placementProps = (lang: Lang) => ({
  // Server dựng sẵn 20 câu, lặp lại bộ câu mẫu cho đủ.
  questions: Array.from({ length: 20 }, (_, i) => {
    const pool = getExercises(lang).filter((e) => e.payload.type === 'multiple_choice');
    return pool[i % pool.length];
  }),
  levels: getLevels(lang),
  attempt: null,
  chosenLevelId: null,
});
