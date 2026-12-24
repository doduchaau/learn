<?php

namespace Modules\Exam\Services;

use Illuminate\Support\Collection;
use Modules\Exam\Models\MockExam;
use Modules\Exam\Models\QuizAttempt;
use Modules\Exam\Models\ToeicLesson;

/**
 * Bốc ngẫu nhiên câu hỏi từ các đề TOEIC Nghe – Đọc đã nhập thành một bài ngắn.
 * Các câu chung một băng nghe hay một bài đọc luôn đi cùng nhau. Chỉ lấy câu đã có lời giải.
 */
class ToeicQuiz
{
    public const SIZES = [10, 20, 30, 50];

    /** @var Collection<string, Collection<int, array>>|null phần => các nhóm câu dùng được */
    private ?Collection $pool = null;

    /** @return list<array{key: string, label: string, skill: string, count: int}> những phần có câu để bốc */
    public function parts(): array
    {
        return collect(ToeicBlueprint::parts(ToeicBlueprint::LISTENING_READING))
            ->map(fn (array $part) => [
                'key' => $part['key'], 'label' => $part['label'], 'skill' => $part['skill'],
                'count' => $this->pool()->get($part['key'], collect())->sum(fn (array $group) => count($group['items'])),
            ])
            ->where('count', '>', 0)->values()->all();
    }

    /** @param  list<string>  $partKeys */
    public function start(int $userId, array $partKeys, int $size): ?QuizAttempt
    {
        $picked = $this->pick($partKeys, $size, $this->timesSeen($userId));
        if ($picked === []) {
            return null;
        }

        $no = 0;
        $keys = [];
        $parts = [];
        foreach (ToeicBlueprint::parts(ToeicBlueprint::LISTENING_READING) as $part) {
            if (! isset($picked[$part['key']])) {
                continue;
            }
            foreach ($picked[$part['key']] as &$group) {
                foreach ($group['items'] as &$item) {
                    $keys[] = self::key($group, $item);
                    $item = ['originNo' => $item['no'], 'no' => ++$no] + $item;
                }
                unset($item);
            }
            unset($group);
            $parts[] = [...array_diff_key($part, ['count' => 1]), 'groups' => $picked[$part['key']]];
        }

        return QuizAttempt::create([
            'user_id' => $userId, 'language' => 'en', 'content' => ['exam' => 'toeic', 'parts' => $parts],
            'question_keys' => $keys, 'answers' => [], 'total' => $no,
        ]);
    }

    /** @return array<int, array> số câu trong bài => lời giải. Tra lúc xem nên lời giải sửa sau vẫn hiện bản mới. */
    public static function lessons(QuizAttempt $attempt): array
    {
        $examIds = collect($attempt->question_keys)->map(fn (string $key) => (int) $key)->unique();
        $bodies = ToeicLesson::whereIn('mock_exam_id', $examIds)->get()
            ->keyBy(fn (ToeicLesson $lesson) => "{$lesson->mock_exam_id}:{$lesson->no}");

        $lessons = [];
        foreach ($attempt->question_keys as $i => $key) {
            if ($bodies->has($key)) {
                $lessons[$i + 1] = $bodies[$key]->body;
            }
        }

        return $lessons;
    }

    /**
     * Chia đều số câu cho các phần đã chọn. Trong mỗi phần, nhóm ít gặp nhất được bốc trước.
     *
     * @param  list<string>  $partKeys
     * @param  array<string, int>  $seen
     * @return array<string, list<array>>
     */
    private function pick(array $partKeys, int $size, array $seen): array
    {
        $waiting = $this->pool()->only($partKeys)->map(fn (Collection $groups) => $groups->shuffle()
            ->sortBy(fn (array $group) => collect($group['items'])->avg(fn (array $item) => $seen[self::key($group, $item)] ?? 0))
            ->values()->all())->all();
        $picked = [];
        $counts = array_fill_keys(array_keys($waiting), 0);
        $left = $size;

        while ($waiting !== []) {
            // Phần đang có ít câu nhất được bốc tiếp.
            $key = array_search(min($counts), $counts, true);
            $fits = array_filter($waiting[$key], fn (array $group) => count($group['items']) <= $left);
            if ($fits === []) {
                unset($waiting[$key], $counts[$key]);

                continue;
            }
            $index = array_key_first($fits);
            $picked[$key][] = $fits[$index];
            $counts[$key] += count($fits[$index]['items']);
            $left -= count($fits[$index]['items']);
            unset($waiting[$key][$index]);
        }

        return $picked;
    }

    /** @return Collection<string, Collection<int, array>> */
    private function pool(): Collection
    {
        if ($this->pool !== null) {
            return $this->pool;
        }

        $explained = ToeicLesson::get(['mock_exam_id', 'no'])
            ->mapWithKeys(fn (ToeicLesson $lesson) => ["{$lesson->mock_exam_id}:{$lesson->no}" => true]);
        $exams = MockExam::where('level_code', ToeicBlueprint::LISTENING_READING)
            ->whereIn('id', ToeicLesson::distinct()->pluck('mock_exam_id'))->get();

        $pool = collect();
        foreach ($exams as $exam) {
            $origin = ['examId' => $exam->id, 'title' => $exam->title, 'mediaBase' => $exam->toPayload()['mediaBase']];
            foreach ($exam->content['parts'] as $part) {
                foreach ($part['groups'] as $group) {
                    $group['origin'] = $origin;
                    if (collect($group['items'])->every(fn (array $item) => $explained->has(self::key($group, $item)))) {
                        $pool->put($part['key'], $pool->get($part['key'], collect())->push($group));
                    }
                }
            }
        }

        return $this->pool = $pool;
    }

    /** @return array<string, int> câu => số lần đã gặp */
    private function timesSeen(int $userId): array
    {
        return array_count_values(QuizAttempt::forUser($userId, 'en')->pluck('question_keys')->flatten()->all());
    }

    private static function key(array $group, array $item): string
    {
        return "{$group['origin']['examId']}:{$item['no']}";
    }
}
