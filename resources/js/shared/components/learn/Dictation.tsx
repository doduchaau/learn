import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { DictationPayload } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { speak, speechAvailable } from '@/lib/speech';
import { dictationMatches, diffDictation } from '@/lib/dictation';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInput } from '@/components/ui/Input';
import { Callout } from '@/components/ui/Callout';
import { Feedback } from './Feedback';
import { SpeakButton } from './SpeakButton';

const TOKEN_CLASS = {
  ok: 'text-[hsl(var(--good-ink))]',
  wrong: 'text-[hsl(var(--bad-ink))] underline decoration-wavy',
  missing: 'tone-bad rounded px-0.5',
  extra: 'text-soft line-through',
} as const;

/**
 * Nghe và chép (đợt 2).
 * Nghe câu đọc lên rồi chép lại — không nhìn thấy chữ cho tới khi chấm.
 * Chấm xong chỉ ra đúng chỗ chép sai: tiếng Trung so từng chữ, tiếng Anh so từng từ.
 */
export function Dictation({ payload, onDone }: { payload: DictationPayload; onDone: (correct: boolean) => void }) {
  const { lang, termFontClass, readingLabel } = useLanguage();
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(false);
  const [plays, setPlays] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const available = speechAvailable();
  const correct = dictationMatches(value, payload.text, lang);
  const diff = checked ? diffDictation(value, payload.text, lang) : [];

  // Đọc lên ngay khi vào bài, khỏi phải bấm thêm một nhịp.
  useEffect(() => {
    if (available) {
      speak(payload.text, lang);
      setPlays(1);
    }
    inputRef.current?.focus();
  }, [payload.text, lang, available]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!checked) setChecked(true);
    else onDone(correct);
  }

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Nghe và chép lại</p>

      {!available && (
        <Callout tone="warn" className="mt-3">
          Trình duyệt này không đọc được thành tiếng. Bài chép chính tả cần giọng đọc, hãy mở bằng trình duyệt khác.
        </Callout>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <SpeakButton
          text={payload.text}
          variant="button"
          buttonVariant="primary"
          size="lg"
          ariaLabel="Nghe lại câu"
          disabled={!available}
          onSpoken={() => setPlays((n) => n + 1)}
        />
        <SpeakButton
          text={payload.text}
          rate={0.55}
          slow
          variant="button"
          buttonVariant="secondary"
          size="md"
          label="Nghe chậm"
          disabled={!available}
          onSpoken={() => setPlays((n) => n + 1)}
        />
      </div>
      <p className="mt-2.5 text-center text-xs text-soft">
        Đã nghe {plays} lần. Nghe bao nhiêu lần cũng được, không trừ điểm.
      </p>

      {payload.hintVi && !checked && (
        <p className="mt-3 text-center text-sm text-soft italic">Đại ý: {payload.hintVi}</p>
      )}

      <form onSubmit={submit} className="mt-5 space-y-3">
        <TextInput
          ref={inputRef}
          aria-label="Chép lại câu vừa nghe"
          value={value}
          readOnly={checked}
          onChange={(e) => setValue(e.target.value)}
          placeholder={lang === 'zh' ? 'Chép lại bằng chữ Hán' : 'Chép lại câu vừa nghe'}
          state={checked ? (correct ? 'good' : 'bad') : 'default'}
          className={cn('h-12 text-center text-lg', termFontClass)}
        />

        {checked && (
          <>
            <Feedback correct={correct}>
              <p className={cn('mt-1 text-lg', termFontClass)}>
                {diff.map((token, i) => (
                  <span key={`${token.text}-${i}`} className={TOKEN_CLASS[token.state]}>
                    {token.text}
                    {lang === 'en' && i < diff.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
              {!correct && (
                <p className="mt-2">
                  Đáp án: <strong className={termFontClass}>{payload.text}</strong>
                </p>
              )}
            </Feedback>
            <div className="surface-2 border-line rounded-xl border px-4 py-3 text-sm">
              {payload.reading && (
                <p className="text-soft">
                  {readingLabel}: {payload.reading}
                </p>
              )}
              <p className="mt-0.5 font-medium text-ink">{payload.translationVi}</p>
            </div>
          </>
        )}

        <Button block size="lg" type="submit" disabled={!checked && value.trim() === ''}>
          {checked ? vi.common.next : vi.common.check}
        </Button>
      </form>
    </Panel>
  );
}
