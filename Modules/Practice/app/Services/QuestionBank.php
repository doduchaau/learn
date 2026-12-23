<?php

namespace Modules\Practice\Services;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Modules\Content\Models\Exercise;

/**
 * Câu hỏi kiểm tra theo kỹ năng, cho bài đầu vào và bài đánh giá.
 * Mọi câu trả về đều quy về một dạng trắc nghiệm (đề, phương án, `answerIndex`), nên nơi dùng
 * chỉ cần một cách chấm. Cùng `$seed` thì ra cùng đề, để lúc chấm server dựng lại được.
 */
class QuestionBank
{
    public const SKILLS = ['vocabulary' => 'Từ vựng', 'listening' => 'Nghe', 'reading' => 'Đọc', 'grammar' => 'Ngữ pháp'];

    public function __construct(private string $language, private ?int $levelId, private int $seed) {}

    /**
     * Có thể trả về ít hơn `$count` nếu cấp này chưa đủ câu của kỹ năng đó.
     *
     * @param  list<int>  $except  id bài đã dùng
     * @return Collection<int, Exercise>
     */
    public function take(string $skill, int $count, array $except = []): Collection
    {
        $picked = match ($skill) {
            'listening' => $this->draw('hear:%', $count, $except),
            'grammar' => $this->draw('gram:%', $count, $except),
            'reading' => $this->readings($count, $except),
            default => $this->bank()->meaningChoice()->whereNotIn('id', $except)->shuffled($this->seed)->limit($count)->get(),
        };

        return $picked->map(fn (Exercise $exercise) => self::asQuestion($exercise));
    }

    private function bank(): Builder
    {
        return Exercise::language($this->language)
            ->when($this->levelId, fn (Builder $query) => $query->where('level_id', $this->levelId));
    }

    private function draw(string $key, int $count, array $except): Collection
    {
        return $this->bank()->where('key', 'like', $key)->whereNotIn('id', $except)
            ->shuffled($this->seed)->limit($count)->get();
    }

    /**
     * Mỗi bài đọc có nhiều câu hỏi. Hỏi rải ra các bài trước rồi mới hỏi thêm câu ở bài cũ,
     * nhưng xếp các câu chung một bài đứng liền nhau cho đỡ phải đọc lại.
     */
    private function readings(int $count, array $except): Collection
    {
        $passages = $this->draw('read:%', $count, $except);
        $questions = collect();

        for ($round = 0; $questions->count() < $count; $round++) {
            $left = $passages->filter(fn (Exercise $e) => $round < count($e->payload['questions']));
            if ($left->isEmpty()) {
                break;
            }
            foreach ($left->take($count - $questions->count()) as $passage) {
                $all = $passage->payload['questions'];
                $question = clone $passage;
                $question->payload = [
                    'passage' => $passage->payload['passage'],
                    ...$all[($this->seed + $round) % count($all)],
                ];
                $questions->push($question);
            }
        }

        return $questions->sortBy(fn (Exercise $e) => $passages->search(fn (Exercise $p) => $p->id === $e->id))->values();
    }

    private static function asQuestion(Exercise $exercise): Exercise
    {
        if ($exercise->type === 'grammar') {
            $payload = $exercise->payload;
            $exercise->payload = [
                'ask' => 'blank',
                'prompt' => $payload['sentence'],
                'hintVi' => $payload['translationVi'],
                'options' => $payload['options'],
                'answerIndex' => $payload['answerIndex'],
            ];
        }
        $exercise->type = 'multiple_choice';

        return $exercise;
    }
}
