import { useLanguage } from '@/lib/language';
import type { MockAnswers, MockContent, MockExam } from '@/lib/types';
import { ToeicListeningReading } from '@/components/learn/ToeicListeningReading';
import { ToeicSpeakingWriting } from '@/components/learn/ToeicSpeakingWriting';

/** Phòng thi TOEIC. Hai bài thi khác hẳn nhau về cách tính giờ nên tách hai phòng. */
export default function ToeicRunner({
  recorded,
  ...room
}: {
  attemptId: number;
  exam: MockExam;
  content: MockContent;
  answers: MockAnswers;
  /** Số các câu nói đã ghi âm xong. */
  recorded: number[];
  secondsLeft: number;
}) {
  const { lang } = useLanguage();
  const url = `/${lang}/mock/attempts/${room.attemptId}`;

  return room.content.parts.some((part) => part.skill === 'speaking')
    ? <ToeicSpeakingWriting {...room} url={url} recorded={recorded} />
    : <ToeicListeningReading {...room} url={url} />;
}
