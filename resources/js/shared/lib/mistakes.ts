import { router } from '@inertiajs/react';
import { silentVisit } from './silentVisit';
import type { Lang } from './types';

/**
 * Báo cho Laravel biết một câu bài tập vừa bị làm sai.
 * Nội dung câu hỏi và đáp án đúng do server tự đọc từ bài tập, ở đây chỉ gửi
 * đáp án mà người học đã chọn (nếu biết), nên không sợ sai lệch dữ liệu.
 */
export function reportWrong(lang: Lang, exerciseId: number, yourAnswer?: string): void {
  router.post(
    `/${lang}/practice/${exerciseId}/wrong`,
    { yourAnswer: yourAnswer ?? null },
    silentVisit,
  );
}
