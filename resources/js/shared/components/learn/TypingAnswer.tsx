import { useState, type FormEvent } from 'react';
import { useLanguage } from '@/lib/language';
import { vi } from '@/lib/i18n';
import { numberToToneMarks, pinyinMatches } from '@/lib/pinyin';
import { cn } from '@/lib/cn';
import { Panel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInput } from '@/components/ui/Input';
import { Feedback } from './Feedback';

/**
 * Gõ đáp án (đợt 2).
 * Tiếng Trung: gõ pinyin, chấp nhận kiểu số (ni3hao3) và tự đổi sang dấu khi hiện lại.
 * Tiếng Anh: chính tả, so khớp không phân biệt hoa thường.
 */
export function TypingAnswer({
  prompt,
  expected,
  hintVi,
  requireTones = true,
  onDone,
}: {
  prompt: string;
  expected: string;
  hintVi?: string;
  requireTones?: boolean;
  /** `typed` là phần người học đã gõ, để ghi vào sổ lỗi sai. */
  onDone: (correct: boolean, typed: string) => void;
}) {
  const { lang, termFontClass, readingLabel } = useLanguage();
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(false);

  const correct =
    lang === 'zh'
      ? pinyinMatches(value, expected, requireTones)
      : value.trim().toLowerCase() === expected.trim().toLowerCase();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!checked) setChecked(true);
    else onDone(correct, value.trim());
  }

  return (
    <Panel className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">
        {lang === 'zh' ? `Gõ ${readingLabel.toLowerCase()} có thanh điệu` : 'Gõ từ tiếng Anh có nghĩa này'}
      </p>
      <p className={cn('mt-5 text-center text-3xl font-semibold text-ink sm:text-4xl', termFontClass)}>{prompt}</p>
      {hintVi && <p className="mt-2 text-center text-sm text-soft">{hintVi}</p>}

      <form onSubmit={submit} className="mt-5 space-y-3">
        <TextInput
          autoFocus
          aria-label="Đáp án của bạn"
          value={checked ? numberToToneMarks(value) : value}
          readOnly={checked}
          onChange={(e) => setValue(e.target.value)}
          placeholder={lang === 'zh' ? 'ví dụ: ni3hao3 hoặc nǐhǎo' : 'gõ đáp án'}
          state={checked ? (correct ? 'good' : 'bad') : 'default'}
          className="h-12 text-center text-lg"
        />
        {checked && (
          <Feedback correct={correct}>
            {!correct && <p>Đáp án: <strong>{expected}</strong></p>}
          </Feedback>
        )}
        <Button block size="lg" type="submit" disabled={!checked && value.trim() === ''}>
          {checked ? vi.common.next : vi.common.check}
        </Button>
      </form>
      {lang === 'zh' && !checked && (
        <p className="mt-2.5 text-center text-xs text-soft">Gõ số sau âm tiết để ra dấu: ni3 → nǐ</p>
      )}
    </Panel>
  );
}
