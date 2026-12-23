import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import type { MockAnswers } from './types';
import { silentVisit } from './silentVisit';

const SAVE_DELAY = 800;

/** Bài làm của một lượt thi: lưu ngầm sau mỗi lần trả lời, nộp một lần. */
export function useMockAttempt(url: string, saved: MockAnswers) {
  const [answers, setAnswers] = useState<MockAnswers>(saved);
  const [sending, setSending] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const answer = useCallback((no: number, value: number | string) => setAnswers((a) => ({ ...a, [no]: value })), []);

  useEffect(() => {
    if (answers === saved || sending) return;
    saveTimer.current = window.setTimeout(() => router.patch(url, { answers }, silentVisit), SAVE_DELAY);
    return () => window.clearTimeout(saveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const submit = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    setSending(true);
    router.post(url, { answers }, { onFinish: () => setSending(false) });
  }, [answers, url]);

  const isDone = (no: number) => answers[no] !== undefined && answers[no] !== '';

  return { answers, answer, submit, sending, isDone };
}

/** Giây còn lại tới một mốc giờ. Đếm theo mốc chứ không trừ dần: tab chạy nền vẫn đúng giờ. */
export function useSecondsUntil(deadline: number | null): number | null {
  const left = () => (deadline === null ? null : Math.max(0, Math.round((deadline - Date.now()) / 1000)));
  const [, tick] = useState(0);
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setInterval(() => tick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, [deadline]);
  return left();
}
