import { useEffect } from 'react';
import { useLanguage } from '@/lib/language';
import { lacksVoice, speak } from '@/lib/speech';
import { cn } from '@/lib/cn';
import { SpeakButton } from './SpeakButton';

/**
 * Đề bài nghe: đọc câu lên, giấu chữ cho tới khi `revealed`.
 * Máy không có giọng đọc thì hiện chữ luôn, để người học không bị mất câu vì thiết bị.
 */
export function ListenPrompt({ text, reading, revealed = false }: { text: string; reading?: string; revealed?: boolean }) {
  const { lang, termFontClass } = useLanguage();
  const silent = lacksVoice(lang);

  useEffect(() => {
    if (!silent) speak(text, lang);
  }, [text, lang, silent]);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {silent ? (
        <p className="text-xs text-soft">Máy này không có giọng đọc phù hợp nên hiện chữ thay cho nghe.</p>
      ) : (
        <div className="flex flex-wrap justify-center gap-2.5">
          <SpeakButton text={text} variant="button" buttonVariant="primary" size="lg" ariaLabel="Nghe lại câu" />
          <SpeakButton text={text} rate={0.55} slow variant="button" size="lg" label="Nghe chậm" />
        </div>
      )}
      {(silent || revealed) && (
        <div>
          <p className={cn('text-xl font-semibold text-ink', termFontClass)}>{text}</p>
          {revealed && reading && <p className="mt-1 text-sm text-soft">{reading}</p>}
        </div>
      )}
    </div>
  );
}
