<?php

namespace Modules\Exam\Services;

use App\Models\User;
use Illuminate\Support\Collection;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Core\Services\Learner;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;

/**
 * Dựng và chấm một bài đánh giá.
 * Server dựng đề (thứ tự cố định) nên lúc chấm chỉ cần nhận đáp án đã chọn,
 * không phải tin câu hỏi do trình duyệt gửi lên.
 */
class ExamPaper
{
    /** Trần số câu một lượt, cho vừa một buổi ngồi. */
    public const MAX_QUESTIONS = 10;

    /** Bài cuối cấp quyết định việc lên cấp nên hỏi nhiều hơn cho bớt may rủi. */
    public const FINAL_QUESTIONS = 20;

    /**
     * Đề của một mẫu: mỗi câu kèm phần thi mà nó thuộc về.
     *
     * @return Collection<int, array{position: int, sectionKey: string, sectionLabel: string, exercise: Exercise}>
     */
    public static function questions(ExamTemplate $template): Collection
    {
        $limit = $template->is_final ? self::FINAL_QUESTIONS : self::MAX_QUESTIONS;
        $bank = Exercise::language($template->language)->meaningChoice();
        $atLevel = (clone $bank)->whereIn('level_id', Level::where('language', $template->language)
            ->where('code', $template->level_code)->select('id'));

        // Mỗi lượt một đề khác; lượt mới chỉ được ghi sau khi chấm nên lúc chấm ra đúng đề đã phát.
        $seed = ExamAttempt::forUser(Learner::id(), $template->language)
            ->where('template_id', $template->id)->count();

        // Cấp chưa có nội dung thì tạm lấy câu của mọi cấp.
        $pool = ($atLevel->exists() ? $atLevel : $bank)
            ->shuffled($seed)->limit($limit)->get();

        if ($pool->isEmpty()) {
            return collect();
        }

        $declared = collect($template->sections)->sum('questionCount');
        $wanted = min($limit, max(1, $declared));

        // Chia số câu cho các phần theo đúng tỷ lệ đã khai trong exam_templates.
        $questions = collect();
        $position = 0;

        foreach ($template->sections as $i => $section) {
            $share = $declared > 0
                ? (int) round($wanted * ($section['questionCount'] / $declared))
                : 0;
            // Phần cuối nhận hết chỗ còn thừa do làm tròn.
            if ($i === count($template->sections) - 1) {
                $share = $wanted - $questions->count();
            }

            for ($n = 0; $n < $share; $n++) {
                $questions->push([
                    'position' => $position,
                    'sectionKey' => $section['key'],
                    'sectionLabel' => $section['label'],
                    'exercise' => $pool[$position % $pool->count()],
                ]);
                $position++;
            }
        }

        return $questions;
    }

    /**
     * Mỗi cấp đủ câu hỏi có một bài kiểm tra cuối cấp. Gọi sau khi sinh bài tập.
     * Dò theo tên nên bài "Kiểm tra cuối cấp A2" có sẵn được dùng lại, không nhân đôi.
     */
    public static function ensureFinals(string $language): void
    {
        foreach (Level::where('language', $language)->orderBy('order')->get() as $level) {
            $enough = Exercise::where('level_id', $level->id)->meaningChoice()->count() >= self::FINAL_QUESTIONS;
            if (! $enough) {
                continue;
            }

            // Nhãn tiếng Anh có đuôi mô tả: "A2 — Cơ bản".
            $label = explode(' — ', $level->label)[0];
            ExamTemplate::updateOrCreate(
                ['language' => $language, 'name' => "Kiểm tra cuối cấp {$label}"],
                [
                    'level_code' => $level->code,
                    'sections' => [[
                        'key' => 'vocabulary', 'label' => 'Từ vựng',
                        'questionCount' => self::FINAL_QUESTIONS, 'durationMin' => 10,
                    ]],
                    'duration_min' => 10,
                    'pass_score' => 70,
                    'total_score' => 100,
                    'is_final' => true,
                ],
            );
        }
    }

    /** Hình dạng cho React: payload bài tập + phần thi. */
    public static function payload(ExamTemplate $template): array
    {
        return self::questions($template)
            ->map(fn (array $q) => [
                ...$q['exercise']->toPayload(),
                'position' => $q['position'],
                'sectionKey' => $q['sectionKey'],
                'sectionLabel' => $q['sectionLabel'],
            ])
            ->values()
            ->all();
    }

    /**
     * Chấm bài và lưu lượt làm.
     *
     * @param  array<int, int|null>  $answers  vị trí câu => thứ tự đáp án đã chọn
     */
    public static function grade(User $user, ExamTemplate $template, array $answers): ExamAttempt
    {
        $questions = self::questions($template);
        $bySection = [];
        $correct = 0;

        foreach ($questions as $q) {
            $key = $q['sectionKey'];
            $bySection[$key] ??= ['key' => $key, 'label' => $q['sectionLabel'], 'correct' => 0, 'total' => 0];
            $bySection[$key]['total']++;

            $chosen = $answers[$q['position']] ?? null;
            if ($chosen !== null && $chosen === ($q['exercise']->payload['answerIndex'] ?? null)) {
                $bySection[$key]['correct']++;
                $correct++;
            }
        }

        $total = max(1, $questions->count());
        $score = (int) round($correct / $total * $template->total_score);

        return ExamAttempt::create([
            'user_id' => $user->id,
            'template_id' => $template->id,
            'language' => $template->language,
            'score' => $score,
            'total_score' => $template->total_score,
            'passed' => $score >= $template->passScore(),
            'by_section' => array_values($bySection),
            'finished_at' => now(),
        ]);
    }
}
