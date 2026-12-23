<?php

namespace Modules\Review\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Content\Models\Exercise;
use Modules\Content\Models\Word;
use Modules\Core\Services\Learner;
use Modules\Practice\Models\Mistake;
use Modules\Practice\Services\ExerciseSet;
use Modules\Review\Models\Card;
use Modules\Review\Models\ReviewLog;
use Modules\Review\Services\CardDeck;
use Modules\Review\Services\LevelPath;

/** Phiên học trong ngày: ôn thẻ → từ mới → bài tập → chữa lỗi sai. */
class ReviewController extends Controller
{
    public function index(string $lang): Response
    {
        $userId = Learner::id();
        $settings = Learner::settings();

        $due = Card::forUser($userId, $lang)->due()
            ->orderBy('due_at')
            ->limit($settings->review_cap[$lang] ?? 120)
            ->get();

        $new = (new CardDeck($settings, $lang))->newCards();

        // Thẻ chỉ mang word_id; gửi kèm từ để phía React khỏi phải gọi thêm.
        $words = Word::whereIn('id', $due->pluck('word_id')->merge($new->pluck('word_id'))->unique())->get();

        return Inertia::render('Review/Review', [
            'title' => 'Ôn tập',
            'dueCards' => $due->map(fn (Card $c) => $c->toPayload())->values(),
            'newCards' => $new->map(fn (Card $c) => $c->toPayload())->values(),
            'words' => $words->map(fn (Word $w) => $w->toPayload())->values(),
            // Dựng sau newCards() ở trên, nên bài tập có cả những từ mới của hôm nay.
            'exercises' => (new ExerciseSet($settings, $lang))->forSession()
                ->map(fn (Exercise $e) => $e->toPayload())->values(),
            'mistakes' => Mistake::forUser($userId, $lang)->stillOpen()->get()
                ->map(fn (Mistake $m) => $m->toPayload())->values(),
        ]);
    }

    /**
     * Lưu một lần chấm thẻ.
     * Lịch kế tiếp do ts-fsrs ở phía React tính (kế hoạch chốt vậy), Laravel chỉ
     * kiểm tra giá trị hợp lệ rồi ghi trạng thái mới cùng một dòng lịch sử ôn.
     */
    public function rate(Request $request, string $lang, Card $card): RedirectResponse
    {
        abort_unless($card->user_id === Learner::id() && $card->language === $lang, 404);

        $data = $request->validate([
            'rating' => ['required', 'in:again,hard,good,easy'],
            'state' => ['required', 'in:new,learning,review,relearning'],
            'stability' => ['required', 'numeric', 'min:0', 'max:36500'],
            'difficulty' => ['required', 'numeric', 'min:0', 'max:10'],
            'reps' => ['required', 'integer', 'min:0'],
            'lapses' => ['required', 'integer', 'min:0'],
            'dueAt' => ['required', 'date'],
            'durationMs' => ['nullable', 'integer', 'min:0', 'max:600000'],
        ]);

        $card->update([
            'state' => $data['state'],
            'stability' => $data['stability'],
            'difficulty' => $data['difficulty'],
            'reps' => $data['reps'],
            'lapses' => $data['lapses'],
            // Trình duyệt gửi giờ UTC; Eloquent ghi thẳng mặt số nên phải đổi múi giờ trước.
            'due_at' => Carbon::parse($data['dueAt'])->setTimezone(config('app.timezone')),
        ]);

        ReviewLog::create([
            'card_id' => $card->id,
            'user_id' => $card->user_id,
            'language' => $card->language,
            'rating' => $data['rating'],
            'duration_ms' => $data['durationMs'] ?? 0,
            'reviewed_at' => now(),
        ]);

        (new CardDeck(Learner::settings(), $lang))->unlockDirections($card);
        if ($card->state === 'review') {
            (new LevelPath(Learner::settings(), $lang))->tryLevelUp();
        }

        return back();
    }
}
