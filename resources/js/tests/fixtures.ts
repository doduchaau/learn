import type {
  Lang, Level, Word, Sentence, GrammarPoint, Exercise, Mistake,
  ExamTemplate, ExamAttempt, DailyStat, LanguageProgress, UserSettings, Card,
} from '@/lib/types';

/* Dữ liệu mẫu cho test giao diện.
   Trước đây đây là nguồn dữ liệu của cả app; từ khi có Laravel thì dữ liệu thật nằm trong
   MySQL/SQLite (seeder đọc Modules/Content/database/seeders/data/seed.json — bản xuất của
   chính file này). Giữ lại ở đây để test dựng props mà không cần máy chủ. */

export const levels: Level[] = [
  { id: 1, language: 'zh', code: 'HSK1', label: 'HSK 1', order: 1, vocabTotal: 300, charTotal: 246 },
  { id: 2, language: 'zh', code: 'HSK2', label: 'HSK 2', order: 2, vocabTotal: 500, charTotal: 371 },
  { id: 3, language: 'zh', code: 'HSK3', label: 'HSK 3', order: 3, vocabTotal: 1000, charTotal: 655 },
  { id: 4, language: 'zh', code: 'HSK4', label: 'HSK 4', order: 4, vocabTotal: 2000, charTotal: 1096 },
  { id: 5, language: 'zh', code: 'HSK5', label: 'HSK 5', order: 5, vocabTotal: 3600, charTotal: 1527 },
  { id: 6, language: 'zh', code: 'HSK6', label: 'HSK 6', order: 6, vocabTotal: 5400, charTotal: 1940 },
  { id: 11, language: 'en', code: 'A1', label: 'A1 — Sơ cấp', order: 1, vocabTotal: 600 },
  { id: 12, language: 'en', code: 'A2', label: 'A2 — Cơ bản', order: 2, vocabTotal: 1200 },
  { id: 13, language: 'en', code: 'B1', label: 'B1 — Trung cấp', order: 3, vocabTotal: 2500 },
  { id: 14, language: 'en', code: 'B2', label: 'B2 — Trên trung cấp', order: 4, vocabTotal: 4000 },
  { id: 15, language: 'en', code: 'C1', label: 'C1 — Cao cấp', order: 5, vocabTotal: 6000 },
  { id: 16, language: 'en', code: 'C2', label: 'C2 — Thành thạo', order: 6, vocabTotal: 8000 },
];

export const words: Word[] = [
  // Tiếng Trung — HSK 1/2
  { id: 1, language: 'zh', levelId: 1, term: '你好', reading: 'nǐ hǎo', meaningVi: 'xin chào', meaningEn: 'hello', topic: 'Giao tiếp', extra: { pinyin: 'nǐ hǎo', strokes: 13 }, source: 'CC-CEDICT', reviewedAt: '2026-12-01' },
  { id: 2, language: 'zh', levelId: 1, term: '谢谢', reading: 'xiè xie', meaningVi: 'cảm ơn', meaningEn: 'thanks', topic: 'Giao tiếp', extra: { pinyin: 'xiè xie' }, source: 'CC-CEDICT', reviewedAt: '2026-12-01' },
  { id: 3, language: 'zh', levelId: 1, term: '学习', reading: 'xué xí', meaningVi: 'học tập', meaningEn: 'to study', topic: 'Học hành', extra: { pinyin: 'xué xí' }, source: 'CC-CEDICT', reviewedAt: null },
  { id: 4, language: 'zh', levelId: 1, term: '工作', reading: 'gōng zuò', meaningVi: 'công việc, làm việc', meaningEn: 'work', topic: 'Công việc', extra: { pinyin: 'gōng zuò' }, source: 'CC-CEDICT', reviewedAt: '2026-12-05' },
  { id: 5, language: 'zh', levelId: 1, term: '电脑', reading: 'diàn nǎo', meaningVi: 'máy tính', meaningEn: 'computer', topic: 'IT', extra: { pinyin: 'diàn nǎo' }, source: 'CC-CEDICT', reviewedAt: null },
  { id: 6, language: 'zh', levelId: 2, term: '问题', reading: 'wèn tí', meaningVi: 'vấn đề, câu hỏi', meaningEn: 'question, problem', topic: 'Công việc', extra: { pinyin: 'wèn tí' }, source: 'CC-CEDICT', reviewedAt: '2026-12-10' },
  { id: 7, language: 'zh', levelId: 2, term: '开始', reading: 'kāi shǐ', meaningVi: 'bắt đầu', meaningEn: 'to begin', topic: 'Đời sống', extra: { pinyin: 'kāi shǐ' }, source: 'CC-CEDICT', reviewedAt: null },
  { id: 8, language: 'zh', levelId: 2, term: '火车站', reading: 'huǒ chē zhàn', meaningVi: 'ga tàu hoả', meaningEn: 'train station', topic: 'Du lịch', extra: { pinyin: 'huǒ chē zhàn' }, source: 'CC-CEDICT', reviewedAt: '2026-12-12' },
  { id: 9, language: 'zh', levelId: 2, term: '觉得', reading: 'jué de', meaningVi: 'cảm thấy, cho rằng', meaningEn: 'to feel, to think', topic: 'Đời sống', extra: { pinyin: 'jué de' }, source: 'CC-CEDICT', reviewedAt: null },
  { id: 10, language: 'zh', levelId: 2, term: '因为', reading: 'yīn wèi', meaningVi: 'bởi vì', meaningEn: 'because', topic: 'Ngữ pháp', extra: { pinyin: 'yīn wèi' }, source: 'CC-CEDICT', reviewedAt: '2026-12-15' },

  // Tiếng Anh — A1/A2
  { id: 101, language: 'en', levelId: 11, term: 'morning', reading: '/ˈmɔːnɪŋ/', meaningVi: 'buổi sáng', topic: 'Đời sống', extra: { ipa: '/ˈmɔːnɪŋ/', pos: 'danh từ' }, source: 'CEFR-J', reviewedAt: '2026-12-01' },
  { id: 102, language: 'en', levelId: 11, term: 'answer', reading: '/ˈɑːnsə/', meaningVi: 'trả lời; câu trả lời', topic: 'Học hành', extra: { ipa: '/ˈɑːnsə/', pos: 'động từ, danh từ' }, source: 'CEFR-J', reviewedAt: '2026-12-02' },
  { id: 103, language: 'en', levelId: 11, term: 'deadline', reading: '/ˈdedlaɪn/', meaningVi: 'hạn chót', topic: 'Công việc', extra: { ipa: '/ˈdedlaɪn/', pos: 'danh từ' }, source: 'CEFR-J', reviewedAt: null },
  { id: 104, language: 'en', levelId: 11, term: 'deploy', reading: '/dɪˈplɔɪ/', meaningVi: 'triển khai (phần mềm)', topic: 'IT', extra: { ipa: '/dɪˈplɔɪ/', pos: 'động từ' }, source: 'Octanove', reviewedAt: null },
  { id: 105, language: 'en', levelId: 12, term: 'available', reading: '/əˈveɪləbl/', meaningVi: 'có sẵn, rảnh', topic: 'Công việc', extra: { ipa: '/əˈveɪləbl/', pos: 'tính từ' }, source: 'CEFR-J', reviewedAt: '2026-12-08' },
  { id: 106, language: 'en', levelId: 12, term: 'luggage', reading: '/ˈlʌɡɪdʒ/', meaningVi: 'hành lý', topic: 'Du lịch', extra: { ipa: '/ˈlʌɡɪdʒ/', pos: 'danh từ' }, source: 'CEFR-J', reviewedAt: '2026-12-09' },
  { id: 107, language: 'en', levelId: 12, term: 'request', reading: '/rɪˈkwest/', meaningVi: 'yêu cầu', topic: 'IT', extra: { ipa: '/rɪˈkwest/', pos: 'danh từ, động từ' }, source: 'CEFR-J', reviewedAt: null },
  { id: 108, language: 'en', levelId: 12, term: 'improve', reading: '/ɪmˈpruːv/', meaningVi: 'cải thiện', topic: 'Học hành', extra: { ipa: '/ɪmˈpruːv/', pos: 'động từ' }, source: 'CEFR-J', reviewedAt: '2026-12-11' },
  { id: 109, language: 'en', levelId: 12, term: 'order', reading: '/ˈɔːdə/', meaningVi: 'gọi món; thứ tự; đơn hàng', topic: 'Ăn uống', extra: { ipa: '/ˈɔːdə/', pos: 'danh từ, động từ' }, source: 'CEFR-J', reviewedAt: null },
  { id: 110, language: 'en', levelId: 12, term: 'although', reading: '/ɔːlˈðəʊ/', meaningVi: 'mặc dù', topic: 'Ngữ pháp', extra: { ipa: '/ɔːlˈðəʊ/', pos: 'liên từ' }, source: 'CEFR-J', reviewedAt: '2026-12-14' },
];

export const sentences: Sentence[] = [
  { id: 1, language: 'zh', levelId: 1, text: '我每天学习汉语。', reading: 'Wǒ měi tiān xuéxí Hànyǔ.', translationVi: 'Mỗi ngày tôi học tiếng Trung.', wordId: 3, source: 'Tatoeba' },
  { id: 2, language: 'zh', levelId: 2, text: '这个问题很难。', reading: 'Zhège wèntí hěn nán.', translationVi: 'Vấn đề này rất khó.', wordId: 6, source: 'Tatoeba' },
  { id: 3, language: 'zh', levelId: 2, text: '因为下雨，所以我没去。', reading: 'Yīnwèi xiàyǔ, suǒyǐ wǒ méi qù.', translationVi: 'Vì trời mưa nên tôi đã không đi.', wordId: 10, source: 'Tatoeba' },
  { id: 101, language: 'en', levelId: 11, text: 'I check my email every morning.', translationVi: 'Sáng nào tôi cũng kiểm tra email.', wordId: 101, source: 'Tatoeba' },
  { id: 102, language: 'en', levelId: 12, text: 'Are you available on Friday?', translationVi: 'Thứ Sáu bạn có rảnh không?', wordId: 105, source: 'Tatoeba' },
  { id: 103, language: 'en', levelId: 12, text: 'Although it was late, he kept working.', translationVi: 'Mặc dù đã muộn, anh ấy vẫn làm tiếp.', wordId: 110, source: 'Tatoeba' },
];

export const grammarPoints: GrammarPoint[] = [
  {
    id: 1, language: 'zh', levelId: 1, title: '是 — câu khẳng định "A là B"',
    explanationVi: 'Dùng 是 để nối chủ ngữ với danh từ làm vị ngữ. Phủ định thêm 不 trước 是. Với tính từ thì không dùng 是, mà dùng 很.',
    examples: [
      { text: '我是学生。', reading: 'Wǒ shì xuéshēng.', translationVi: 'Tôi là học sinh.' },
      { text: '他不是老师。', reading: 'Tā bú shì lǎoshī.', translationVi: 'Anh ấy không phải giáo viên.' },
    ],
  },
  {
    id: 2, language: 'zh', levelId: 2, title: '因为…所以… — vì… nên…',
    explanationVi: 'Cặp liên từ chỉ nguyên nhân – kết quả. Tiếng Trung dùng được cả hai vế, khác tiếng Việt thường chỉ giữ một vế.',
    examples: [{ text: '因为很忙，所以我没来。', reading: 'Yīnwèi hěn máng, suǒyǐ wǒ méi lái.', translationVi: 'Vì bận quá nên tôi đã không đến.' }],
  },
  {
    id: 101, language: 'en', levelId: 11, title: 'Thì hiện tại đơn — thói quen',
    explanationVi: 'Dùng cho việc lặp đi lặp lại. Ngôi thứ ba số ít thêm -s vào động từ. Phủ định mượn trợ động từ do/does.',
    examples: [
      { text: 'She works at a bank.', translationVi: 'Cô ấy làm ở ngân hàng.' },
      { text: 'They do not live here.', translationVi: 'Họ không sống ở đây.' },
    ],
  },
  {
    id: 102, language: 'en', levelId: 12, title: 'although vs. but — mặc dù / nhưng',
    explanationVi: 'Tiếng Anh chỉ dùng một trong hai, không dùng cả cặp như tiếng Việt "mặc dù… nhưng…". Viết "Although it rained, but we went" là sai.',
    examples: [{ text: 'Although it rained, we went out.', translationVi: 'Mặc dù trời mưa, chúng tôi vẫn ra ngoài.' }],
  },
];

export const exercises: Exercise[] = [
  {
    id: 1, language: 'zh', levelId: 1,
    payload: { type: 'multiple_choice', prompt: '学习', promptReading: 'xué xí', options: ['học tập', 'công việc', 'bắt đầu', 'cảm thấy'], answerIndex: 0, hintVi: 'Gồm chữ 学 (học) và 习 (tập).' },
  },
  {
    id: 2, language: 'zh', levelId: 2,
    payload: { type: 'fill_blank', sentence: '这个 ___ 很难。', reading: 'Zhège ___ hěn nán.', translationVi: 'Vấn đề này rất khó.', blankIndex: 1, options: ['问题', '工作', '电脑', '火车站'], answerIndex: 0 },
  },
  {
    id: 3, language: 'zh', levelId: 1,
    payload: { type: 'sentence_order', tokens: ['我', '每天', '学习', '汉语'], answer: ['我', '每天', '学习', '汉语'], translationVi: 'Mỗi ngày tôi học tiếng Trung.' },
  },
  {
    id: 4, language: 'zh', levelId: 1,
    payload: {
      type: 'matching',
      left: [
        { id: 'a', text: '你好', reading: 'nǐ hǎo' },
        { id: 'b', text: '谢谢', reading: 'xiè xie' },
        { id: 'c', text: '电脑', reading: 'diàn nǎo' },
        { id: 'd', text: '开始', reading: 'kāi shǐ' },
      ],
      right: [
        { id: 'c', text: 'máy tính' },
        { id: 'a', text: 'xin chào' },
        { id: 'd', text: 'bắt đầu' },
        { id: 'b', text: 'cảm ơn' },
      ],
    },
  },
  {
    id: 101, language: 'en', levelId: 11,
    payload: { type: 'multiple_choice', prompt: 'deadline', promptReading: '/ˈdedlaɪn/', options: ['hạn chót', 'buổi sáng', 'hành lý', 'yêu cầu'], answerIndex: 0, hintVi: 'dead + line: "vạch chết" — mốc không được trễ.' },
  },
  {
    id: 102, language: 'en', levelId: 12,
    payload: { type: 'fill_blank', sentence: 'Are you ___ on Friday?', translationVi: 'Thứ Sáu bạn có rảnh không?', blankIndex: 2, options: ['available', 'luggage', 'improve', 'order'], answerIndex: 0 },
  },
  {
    id: 103, language: 'en', levelId: 12,
    payload: { type: 'sentence_order', tokens: ['he', 'Although', 'it was late,', 'kept working'], answer: ['Although', 'it was late,', 'he', 'kept working'], translationVi: 'Mặc dù đã muộn, anh ấy vẫn làm tiếp.' },
  },
  {
    id: 104, language: 'en', levelId: 11,
    payload: {
      type: 'matching',
      left: [
        { id: 'a', text: 'morning', reading: '/ˈmɔːnɪŋ/' },
        { id: 'b', text: 'answer', reading: '/ˈɑːnsə/' },
        { id: 'c', text: 'deploy', reading: '/dɪˈplɔɪ/' },
        { id: 'd', text: 'luggage', reading: '/ˈlʌɡɪdʒ/' },
      ],
      right: [
        { id: 'b', text: 'trả lời' },
        { id: 'd', text: 'hành lý' },
        { id: 'a', text: 'buổi sáng' },
        { id: 'c', text: 'triển khai' },
      ],
    },
  },
  {
    id: 5, language: 'zh', levelId: 2,
    payload: {
      type: 'dictation',
      text: '我每天坐火车去工作。',
      reading: 'Wǒ měi tiān zuò huǒchē qù gōngzuò.',
      translationVi: 'Mỗi ngày tôi đi tàu hỏa đi làm.',
      hintVi: 'Nói về cách đi làm hàng ngày.',
    },
  },
  {
    id: 6, language: 'zh', levelId: 2,
    payload: {
      type: 'reading',
      title: '小李的一天',
      passage:
        '小李是公司的职员。他每天七点起床，八点坐火车去公司。\n' +
        '因为今天有很多问题，所以他晚上九点才回家。他觉得很累，但是很高兴。',
      reading:
        'Xiǎo Lǐ shì gōngsī de zhíyuán. Tā měi tiān qī diǎn qǐchuáng, bā diǎn zuò huǒchē qù gōngsī. ' +
        'Yīnwèi jīntiān yǒu hěn duō wèntí, suǒyǐ tā wǎnshang jiǔ diǎn cái huí jiā. Tā juéde hěn lèi, dànshì hěn gāoxìng.',
      translationVi:
        'Tiểu Lý là nhân viên công ty. Mỗi ngày anh ấy dậy lúc bảy giờ, tám giờ đi tàu hỏa đến công ty.\n' +
        'Vì hôm nay nhiều việc rắc rối nên mãi chín giờ tối anh ấy mới về nhà. Anh ấy thấy rất mệt, nhưng rất vui.',
      glossary: [
        { term: '职员', meaningVi: 'nhân viên' },
        { term: '起床', meaningVi: 'ngủ dậy' },
        { term: '累', meaningVi: 'mệt' },
      ],
      questions: [
        {
          prompt: '小李怎么去公司？',
          options: ['坐火车', '走路', '开车', '坐飞机'],
          answerIndex: 0,
        },
        {
          prompt: '他今天为什么回家很晚？',
          options: ['因为有很多问题', '因为下雨', '因为火车晚', '因为他很累'],
          answerIndex: 0,
        },
      ],
    },
  },
  {
    id: 105, language: 'en', levelId: 12,
    payload: {
      type: 'dictation',
      text: 'Please send me the report before the deadline.',
      reading: '/pliːz send miðə rɪˈpɔːt bɪˈfɔː ðə ˈdedlaɪn/',
      translationVi: 'Làm ơn gửi tôi báo cáo trước hạn chót.',
      hintVi: 'Một câu nhậy việc trong email công việc.',
    },
  },
  {
    id: 106, language: 'en', levelId: 12,
    payload: {
      type: 'reading',
      title: 'A short email from the team lead',
      passage:
        'Hi Nam,\n\n' +
        'The client moved the deadline to Thursday, so we need the first version two days earlier than planned. ' +
        'I am available on Wednesday morning if you want to go through the open questions together. ' +
        'Although the schedule is tight, we do not have to improve the design this week — just make it work.\n\n' +
        'Thanks,\nLan',
      translationVi:
        'Chào Nam,\n\n' +
        'Khách hàng đẩy hạn chót sang thứ Năm, nên bản đầu tiên phải xong sớm hơn dự tính hai ngày. ' +
        'Sáng thứ Tư tôi rảnh, nếu bạn muốn cùng rà lại các câu hỏi còn treo. ' +
        'Mặc dù lịch gấp, tuần này chưa cần cải thiện thiết kế — cứ làm cho nó chạy đã.\n\n' +
        'Cảm ơn,\nLan',
      glossary: [
        { term: 'move a deadline', meaningVi: 'dời hạn chót' },
        { term: 'tight schedule', meaningVi: 'lịch gấp' },
        { term: 'open questions', meaningVi: 'câu hỏi còn treo' },
      ],
      questions: [
        {
          prompt: 'When is the first version due now?',
          options: ['Two days earlier than planned', 'On Friday', 'Next week', 'It has not changed'],
          answerIndex: 0,
        },
        {
          prompt: 'What does Lan say about the design this week?',
          options: ['It does not need improving yet', 'It must be redesigned', 'The client will design it', 'It is already finished'],
          answerIndex: 0,
        },
        {
          prompt: 'When is Lan available to talk?',
          options: ['Wednesday morning', 'Thursday evening', 'Any time', 'Monday'],
          answerIndex: 0,
        },
      ],
    },
  },
  {
    id: 7, language: 'zh', levelId: 1,
    payload: {
      type: 'speaking',
      text: '你好，我叫小明。',
      reading: 'Nǐ hǎo, wǒ jiào Xiǎo Míng.',
      translationVi: 'Xin chào, tôi tên là Tiểu Minh.',
    },
  },
  {
    id: 107, language: 'en', levelId: 11,
    payload: {
      type: 'speaking',
      text: 'Could you send me the report, please?',
      reading: '/kʊd juː send miː ðə rɪˈpɔːt pliːz/',
      translationVi: 'Bạn gửi cho tôi bản báo cáo nhé?',
    },
  },
];

export const mistakes: Mistake[] = [
  { id: 1, language: 'zh', exerciseId: 2, prompt: '这个 ___ 很难。', yourAnswer: '工作', correctAnswer: '问题', correctStreak: 1, lastWrongAt: '2026-12-20' },
  { id: 2, language: 'zh', exerciseId: 1, prompt: '觉得', yourAnswer: 'bắt đầu', correctAnswer: 'cảm thấy, cho rằng', correctStreak: 0, lastWrongAt: '2026-12-21' },
  { id: 3, language: 'zh', exerciseId: 3, prompt: '我 / 每天 / 学习 / 汉语', yourAnswer: '我 学习 每天 汉语', correctAnswer: '我 每天 学习 汉语', correctStreak: 2, lastWrongAt: '2026-12-18' },
  { id: 101, language: 'en', exerciseId: 103, prompt: 'Although / it was late, / he / kept working', yourAnswer: 'Although it was late, but he kept working', correctAnswer: 'Although it was late, he kept working', correctStreak: 0, lastWrongAt: '2026-12-21' },
  { id: 102, language: 'en', exerciseId: 102, prompt: 'Are you ___ on Friday?', yourAnswer: 'improve', correctAnswer: 'available', correctStreak: 1, lastWrongAt: '2026-12-19' },
];

export const examTemplates: ExamTemplate[] = [
  {
    id: 1, language: 'zh', name: 'Đề thử HSK 2', levelCode: 'HSK2', durationMin: 50, passScore: 120, totalScore: 200,
    sections: [
      { key: 'listening', label: 'Nghe hiểu', questionCount: 35, durationMin: 25 },
      { key: 'reading', label: 'Đọc hiểu', questionCount: 25, durationMin: 22 },
    ],
  },
  {
    id: 2, language: 'zh', name: 'Đề thử HSK 3', levelCode: 'HSK3', durationMin: 90, passScore: 180, totalScore: 300,
    sections: [
      { key: 'listening', label: 'Nghe hiểu', questionCount: 40, durationMin: 35 },
      { key: 'reading', label: 'Đọc hiểu', questionCount: 30, durationMin: 30 },
      { key: 'writing', label: 'Viết', questionCount: 10, durationMin: 15 },
    ],
  },
  {
    id: 101, language: 'en', name: 'Đề thử TOEIC rút gọn', levelCode: 'B1', durationMin: 60, passScore: 60, totalScore: 100,
    sections: [
      { key: 'listening', label: 'Nghe hiểu', questionCount: 50, durationMin: 30 },
      { key: 'reading', label: 'Đọc hiểu', questionCount: 50, durationMin: 30 },
    ],
  },
  {
    id: 102, language: 'en', name: 'Kiểm tra cuối cấp A2', levelCode: 'A2', durationMin: 30, passScore: 70, totalScore: 100,
    sections: [
      { key: 'vocab', label: 'Từ vựng', questionCount: 20, durationMin: 12 },
      { key: 'grammar', label: 'Ngữ pháp', questionCount: 15, durationMin: 10 },
      { key: 'reading', label: 'Đọc hiểu', questionCount: 10, durationMin: 8 },
    ],
  },
];

export const examAttempts: ExamAttempt[] = [
  {
    id: 1, templateId: 1, templateName: 'Đề thử HSK 2', language: 'zh', score: 148, totalScore: 200, passed: true, finishedAt: '2026-12-14',
    bySection: [
      { key: 'listening', label: 'Nghe hiểu', correct: 24, total: 35 },
      { key: 'reading', label: 'Đọc hiểu', correct: 20, total: 25 },
    ],
  },
  {
    id: 2, templateId: 102, templateName: 'Kiểm tra cuối cấp A2', language: 'en', score: 64, totalScore: 100, passed: false, finishedAt: '2026-12-17',
    bySection: [
      { key: 'vocab', label: 'Từ vựng', correct: 16, total: 20 },
      { key: 'grammar', label: 'Ngữ pháp', correct: 6, total: 15 },
      { key: 'reading', label: 'Đọc hiểu', correct: 6, total: 10 },
    ],
  },
];

const makeStats = (seed: number): DailyStat[] =>
  Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86_400_000);
    const wave = Math.abs(Math.sin((i + seed) / 2));
    return {
      date: d.toISOString().slice(0, 10),
      newCount: Math.round(4 + wave * 6),
      reviewCount: Math.round(18 + wave * 30),
      correctRate: 0.72 + wave * 0.2,
      minutes: Math.round(12 + wave * 22),
    };
  });

export const dailyStats: Record<Lang, DailyStat[]> = { zh: makeStats(1), en: makeStats(4) };

export const progress: Record<Lang, LanguageProgress> = {
  zh: {
    language: 'zh', currentLevelCode: 'HSK2', dueCount: 24, newAvailable: 10,
    learnedWords: 312, totalWords: 500, streakDays: 12, retention: 0.86, minutesToday: 8, mistakeCount: 3,
  },
  en: {
    language: 'en', currentLevelCode: 'A2', dueCount: 17, newAvailable: 10,
    learnedWords: 840, totalWords: 1200, streakDays: 12, retention: 0.91, minutesToday: 0, mistakeCount: 2,
  },
};

export const defaultSettings: UserSettings = {
  levelIds: {},
  newPerDay: { zh: 10, en: 10 },
  reviewCap: { zh: 120, en: 120 },
  masteryThreshold: 80,
  examThreshold: 70,
  ttsEnabled: true,
  showPinyinFirst: false,
  theme: 'system',
};

/** Thẻ ôn mẫu, gắn với từ theo wordId. */
export const cards: Card[] = words.slice(0, 12).map((w, i) => ({
  id: 1000 + i,
  userId: 1,
  language: w.language,
  wordId: w.id,
  direction: (['recognize', 'recall', 'listen'] as const)[i % 3],
  state: i % 4 === 0 ? 'new' : 'review',
  stability: 1 + (i % 5) * 1.8,
  difficulty: 4 + (i % 4),
  dueAt: new Date(Date.now() - (i % 3) * 86_400_000).toISOString(),
  reps: i,
  lapses: i % 2,
}));

/* ——— Truy vấn theo ngôn ngữ: khớp đúng chỗ sau này gọi API ——— */
export const getLevels = (lang: Lang) => levels.filter((l) => l.language === lang);
export const getWords = (lang: Lang) => words.filter((w) => w.language === lang);
export const getSentences = (lang: Lang) => sentences.filter((s) => s.language === lang);
export const getGrammar = (lang: Lang) => grammarPoints.filter((g) => g.language === lang);
export const getExercises = (lang: Lang) => exercises.filter((e) => e.language === lang);
export const getMistakes = (lang: Lang) => mistakes.filter((m) => m.language === lang);
export const getExamTemplates = (lang: Lang) => examTemplates.filter((t) => t.language === lang);
export const getExamAttempts = (lang: Lang) => examAttempts.filter((a) => a.language === lang);
export const getProgress = (lang: Lang) => progress[lang];
export const getStats = (lang: Lang) => dailyStats[lang];
export const getCards = (lang: Lang) => cards.filter((c) => c.language === lang);
export const getLevelLabel = (levelId: number) => levels.find((l) => l.id === levelId)?.label ?? '—';
export const getWordById = (id: number) => words.find((w) => w.id === id);
