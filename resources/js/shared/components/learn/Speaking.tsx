import { useEffect, useRef, useState } from 'react';
import type { SpeakingPayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { speechAvailable } from '@/lib/speech';
import { listenOnce, recognitionAvailable } from '@/lib/recognition';
import { scorePronunciation, type PronunciationScore } from '@/lib/pronunciation';
import { tokenize } from '@/lib/dictation';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Callout';
import { IconMic, IconStop } from '@/components/ui/Icons';
import { Feedback } from './Feedback';
import { SpeakButton } from './SpeakButton';

const VERDICT_TEXT = {
  good: 'Nghe rõ và đúng chữ.',
  close: 'Gần đúng — còn vài chữ chưa ra.',
  retry: 'Chưa ra chữ. Nghe mẫu rồi nói lại chậm hơn.',
} as const;

/**
 * Luyện nói (giai đoạn cuối theo kế hoạch).
 * Nghe mẫu → bấm nói → máy nghe lại và so chữ. Không tính vào điểm phiên học
 * vì nhận dạng giọng nói còn phập phù; chỉ để tự soi mình.
 */
export function Speaking({ payload, onDone }: { payload: SpeakingPayload; onDone: (correct: boolean) => void }) {
  const { lang, termFontClass } = useLanguage();
  const [listening, setListening] = useState(false);
  const [score, setScore] = useState<PronunciationScore | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const stopRef = useRef<() => void>(() => {});

  const canListen = recognitionAvailable();
  const units = tokenize(payload.text, lang);

  useEffect(() => () => stopRef.current(), []);

  async function record() {
    setError(null);
    setScore(null);
    setListening(true);
    const session = listenOnce(lang);
    stopRef.current = session.stop;
    try {
      const heard = await session.promise;
      setScore(scorePronunciation(heard.transcript, payload.text, lang));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không nhận dạng được lần này.');
    } finally {
      setListening(false);
      setTries((n) => n + 1);
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Luyện nói</p>

      <div className="surface-2 border-line mt-4 rounded-2xl border px-4 py-6 text-center">
        <p className={cn('text-2xl leading-relaxed font-semibold text-ink sm:text-[28px]', termFontClass)}>
          {score
            ? units.map((unit, i) => (
                <span
                  key={`${unit}-${i}`}
                  className={cn(
                    'rounded px-0.5',
                    score.matched[i] ? 'text-[hsl(var(--good-ink))]' : 'text-[hsl(var(--bad-ink))]',
                  )}
                >
                  {unit}
                  {lang === 'en' && i < units.length - 1 ? ' ' : ''}
                </span>
              ))
            : payload.text}
        </p>
        {payload.reading && <p className="mt-2.5 text-sm text-soft">{payload.reading}</p>}
        <p className="mt-1 text-sm text-soft italic">{payload.translationVi}</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {speechAvailable() && (
          <SpeakButton
            text={payload.text}
            rate={0.8}
            variant="button"
            buttonVariant="secondary"
            size="md"
            label="Nghe mẫu"
          />
        )}
        {listening ? (
          <Button variant="danger" size="lg" onClick={() => stopRef.current()}>
            <IconStop className="h-4 w-4" />
            <span>Dừng thu</span>
          </Button>
        ) : (
          <Button size="lg" onClick={record} disabled={!canListen}>
            <IconMic className="h-4 w-4" />
            <span>{tries === 0 ? 'Bấm rồi nói' : 'Nói lại'}</span>
          </Button>
        )}
      </div>

      {!canListen && (
        <Callout tone="warn" className="mt-4">
          Trình duyệt này không nhận dạng được giọng nói. Chrome trên máy tính và Android làm được;
          phần luyện nói cũng cần mạng nên không dùng offline.
        </Callout>
      )}

      {listening && (
        <div role="status" className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-accent">
          <span className="bg-accent h-2.5 w-2.5 animate-ping rounded-full" aria-hidden="true" />
          <span>Đang nghe… nói cả câu rồi dừng lại.</span>
        </div>
      )}

      {error && (
        <Callout tone="bad" role="status" className="mt-4">
          {error}
        </Callout>
      )}

      {score && (
        <div className="animate-card-enter mt-4 space-y-2.5">
          <Feedback correct={score.verdict === 'good'}>
            <p>{VERDICT_TEXT[score.verdict]}</p>
            <p className="mt-1">
              Máy nghe thành: <strong className={termFontClass}>{score.heard || '(không rõ)'}</strong> ·
              đúng {Math.round(score.ratio * 100)}% số chữ
            </p>
          </Feedback>
          <p className="text-xs text-soft">
            Nhận dạng giọng nói còn phập phù nên phần này không tính vào điểm phiên học.
          </p>
        </div>
      )}

      <Button block size="lg" variant="secondary" className="mt-5" onClick={() => onDone(score?.verdict === 'good')}>
        {vi.common.next}
      </Button>
    </Panel>
  );
}
