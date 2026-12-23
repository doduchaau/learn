/*
 * Xuất dữ liệu mẫu (nay là fixtures của test) ra JSON cho seeder của Laravel.
 * Chạy một lần lúc chuyển sang dữ liệu thật: node --experimental-strip-types scripts/export-seed.ts
 * Sau này nhập dữ liệu thật thì thay bằng lệnh nhập của module Content, không dùng file này nữa.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const mock = await import(pathToFileURL(resolve(root, 'resources/js/tests/fixtures.ts')).href);

const out = {
  levels: mock.levels,
  words: mock.words,
  sentences: mock.sentences,
  grammarPoints: mock.grammarPoints,
  exercises: mock.exercises,
  mistakes: mock.mistakes,
  examTemplates: mock.examTemplates,
  examAttempts: mock.examAttempts,
  cards: mock.cards,
  progress: mock.progress,
  settings: mock.defaultSettings,
};

const target = resolve(root, 'Modules/Content/database/seeders/data/seed.json');
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`Đã xuất ${out.words.length} từ, ${out.exercises.length} bài tập vào ${target}`);
