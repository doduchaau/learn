import type { ExercisePayload } from '@/lib/types';
import { MultipleChoice } from './MultipleChoice';
import { FillBlank } from './FillBlank';
import { SentenceOrder } from './SentenceOrder';
import { Matching } from './Matching';
import { Dictation } from './Dictation';
import { ReadingComprehension } from './ReadingComprehension';
import { Speaking } from './Speaking';

/** Chọn đúng component theo loại bài tập. Thêm loại mới chỉ cần thêm một nhánh. */
export function ExerciseView({
  payload,
  onDone,
}: {
  payload: ExercisePayload;
  onDone: (correct: boolean) => void;
}) {
  switch (payload.type) {
    case 'multiple_choice':
    case 'listening':
      return <MultipleChoice payload={payload} onDone={onDone} />;
    case 'fill_blank':
    case 'grammar':
      return <FillBlank payload={payload} onDone={onDone} />;
    case 'sentence_order':
      return <SentenceOrder payload={payload} onDone={onDone} />;
    case 'matching':
      return <Matching payload={payload} onDone={onDone} />;
    case 'dictation':
      return <Dictation payload={payload} onDone={onDone} />;
    case 'reading':
      return <ReadingComprehension payload={payload} onDone={onDone} />;
    case 'speaking':
      return <Speaking payload={payload} onDone={onDone} />;
  }
}
