<?php

namespace Modules\Core\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Level;
use Modules\Core\Models\PlacementAttempt;
use Modules\Core\Services\Learner;
use Modules\Core\Services\Placement;
use Modules\Review\Services\FocusReview;
use Modules\Review\Services\LevelPath;
use Modules\Stats\Services\Progress;
use Modules\Stats\Services\Roadmap;

/** Trang chung: hôm nay, cài đặt, kiểm tra đầu vào, nguồn dữ liệu. */
class CoreController extends Controller
{
    public function today(string $lang): Response
    {
        return Inertia::render('Core/Today', [
            'title' => 'Hôm nay',
            // Trang này nhắc cả ngôn ngữ còn lại nên cần tiến độ của cả hai.
            'progress' => Progress::bothLanguages(),
            'levels' => Progress::levels($lang),
            'path' => (new Roadmap(Learner::settings(), $lang))->summary(),
            'focus' => (new FocusReview(Learner::settings(), $lang))->summary(),
        ]);
    }

    public function roadmap(string $lang): Response
    {
        return Inertia::render('Core/Roadmap', [
            'title' => 'Lộ trình',
            'roadmap' => (new Roadmap(Learner::settings(), $lang))->full(),
        ]);
    }

    public function settings(): Response
    {
        $levelIds = Learner::settings()->level_ids ?? [];
        $labels = Level::whereIn('id', $levelIds)->pluck('label', 'id');

        return Inertia::render('Core/Settings', [
            'title' => 'Cài đặt',
            'settings' => Learner::settings()->toPayload(),
            'levelLabels' => [
                'zh' => $labels[$levelIds['zh'] ?? 0] ?? null,
                'en' => $labels[$levelIds['en'] ?? 0] ?? null,
            ],
        ]);
    }

    public function placement(string $lang): Response
    {
        $latest = PlacementAttempt::forUser(Learner::id(), $lang)->latest('finished_at')->first();

        return Inertia::render('Core/Placement', [
            'title' => 'Kiểm tra đầu vào',
            'levels' => Progress::levels($lang),
            // Server dựng sẵn bộ câu hỏi để lúc chấm không phải tin số liệu gửi lên.
            'questions' => Placement::questions($lang)
                ->map(fn (Exercise $e) => $e->toPayload())->values(),
            'attempt' => $latest?->toPayload(),
            'chosenLevelId' => Learner::settings()->level_ids[$lang] ?? null,
        ]);
    }

    /** Lưu cài đặt: hai ngôn ngữ có giới hạn riêng nên nhận cả hai cùng lúc. */
    public function saveSettings(Request $request, string $lang): RedirectResponse
    {
        $data = $request->validate([
            'newPerDay.zh' => ['required', 'integer', 'min:0', 'max:100'],
            'newPerDay.en' => ['required', 'integer', 'min:0', 'max:100'],
            'reviewCap.zh' => ['required', 'integer', 'min:10', 'max:999'],
            'reviewCap.en' => ['required', 'integer', 'min:10', 'max:999'],
            'masteryThreshold' => ['required', 'integer', 'min:50', 'max:100'],
            'examThreshold' => ['required', 'integer', 'min:50', 'max:100'],
            'ttsEnabled' => ['required', 'boolean'],
            'showPinyinFirst' => ['required', 'boolean'],
            'theme' => ['required', 'in:light,dark,system'],
        ]);

        Learner::settings()->update([
            'new_per_day' => $data['newPerDay'],
            'review_cap' => $data['reviewCap'],
            'mastery_threshold' => $data['masteryThreshold'],
            'exam_threshold' => $data['examThreshold'],
            'tts_enabled' => $data['ttsEnabled'],
            'show_pinyin_first' => $data['showPinyinFirst'],
            'theme' => $data['theme'],
        ]);

        // Hạ ngưỡng có thể làm người học đủ điều kiện lên cấp ngay.
        foreach (['zh', 'en'] as $language) {
            (new LevelPath(Learner::settings(), $language))->tryLevelUp();
        }

        return back()->with('status', 'Đã lưu cài đặt.');
    }

    /** Nộp bài kiểm tra đầu vào: chấm ở server rồi ghi cấp vào hồ sơ. */
    public function gradePlacement(Request $request, string $lang): RedirectResponse
    {
        $data = $request->validate([
            'answers' => ['required', 'array', 'min:1'],
            'answers.*' => ['nullable', 'integer', 'min:0', 'max:9'],
        ]);

        $answers = collect($data['answers'])
            ->filter(fn ($choice) => $choice !== null)
            ->mapWithKeys(fn ($choice, $id) => [(int) $id => (int) $choice])
            ->all();

        $attempt = Placement::grade(Learner::current(), $lang, $answers);

        return back()->with('status', "Đúng {$attempt->correct}/{$attempt->total} câu.");
    }

    /** Tự chọn cấp (bỏ qua bài kiểm tra, hoặc không đồng ý với cấp được xếp). */
    public function chooseLevel(Request $request, string $lang): RedirectResponse
    {
        $levelId = $request->validate([
            'levelId' => ['required', 'integer', 'exists:levels,id'],
        ])['levelId'];

        abort_unless(
            Level::whereKey($levelId)->where('language', $lang)->exists(),
            404,
        );

        Placement::setLevel(Learner::current(), $lang, $levelId);

        return back()->with('status', 'Đã đặt trình độ.');
    }

    public function sources(): Response
    {
        return Inertia::render('Core/Sources', ['title' => 'Nguồn dữ liệu']);
    }
}
