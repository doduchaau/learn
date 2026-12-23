<?php

namespace Modules\Content\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Content\Models\GrammarPoint;
use Modules\Content\Models\Sentence;
use Modules\Content\Models\Word;
use Modules\Core\Services\Learner;
use Modules\Practice\Services\ExerciseBuilder;
use Modules\Review\Services\CardDeck;
use Modules\Stats\Services\Progress;

/** Nội dung học: từ mới, tra từ, ngữ pháp, duyệt nghĩa tiếng Việt. */
class ContentController extends Controller
{
    /** Số từ gửi xuống mỗi lượt ở trang Từ vựng và trang Duyệt nghĩa: cả kho hơn chục nghìn từ, không gửi hết. */
    private const PAGE = 100;

    private const CURATE_PAGE = 300;

    private const MAX_ROWS = 2000;

    public function learn(string $lang): Response
    {
        $settings = Learner::settings();
        $limit = $settings->new_per_day[$lang] ?? 10;

        // Đúng những từ mà phiên ôn hôm nay sẽ hỏi, cùng thứ tự.
        $wordIds = (new CardDeck($settings, $lang))->newCards()->pluck('word_id');

        $words = Word::whereIn('id', $wordIds)->get()
            ->sortBy(fn (Word $w) => $wordIds->search($w->id));

        return Inertia::render('Content/Learn', [
            'title' => 'Từ mới',
            'words' => $words->map(fn (Word $w) => $w->toPayload())->values(),
            'sentences' => Sentence::language($lang)->whereIn('word_id', $wordIds)->get()
                ->map(fn (Sentence $s) => $s->toPayload())->values(),
            'levels' => Progress::levels($lang),
            'newPerDay' => $limit,
        ]);
    }

    public function vocabulary(Request $request, string $lang): Response
    {
        $filter = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'level' => ['nullable', 'integer'],
            'unreviewed' => ['nullable', 'boolean'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_ROWS],
        ]);
        $search = trim($filter['q'] ?? '');
        $matched = Word::language($lang)->search($search)
            ->when($filter['level'] ?? null, fn ($query, $level) => $query->where('level_id', $level))
            ->when($filter['unreviewed'] ?? false, fn ($query) => $query->unreviewed());

        return Inertia::render('Content/Vocabulary', [
            'title' => 'Từ vựng',
            'words' => fn () => (clone $matched)
                // Gõ "hào" thì từ đúng chữ đó đứng trước những từ chỉ chứa nó.
                ->when($search !== '', fn ($query) => $query->orderByRaw(
                    'case when lower(term) = ? then 0 when lower(meaning_vi) = ? then 1 else 2 end',
                    [mb_strtolower($search), mb_strtolower($search)],
                ))
                ->orderBy('level_id')->orderByRaw('coalesce(stage, 9999)')->orderBy('id')
                ->limit((int) ($filter['limit'] ?? self::PAGE))->get()
                ->map(fn (Word $w) => $w->toPayload())->values(),
            'total' => fn () => $matched->count(),
            'allCount' => fn () => Word::language($lang)->count(),
            'levels' => Progress::levels($lang),
        ]);
    }

    public function grammar(string $lang): Response
    {
        return Inertia::render('Content/Grammar', [
            'title' => 'Ngữ pháp',
            'grammar' => GrammarPoint::language($lang)->orderBy('level_id')->orderBy('id')->get()
                ->map(fn (GrammarPoint $g) => $g->toPayload())->values(),
            'levels' => Progress::levels($lang),
        ]);
    }

    public function curate(Request $request, string $lang): Response
    {
        $search = $request->validate(['q' => ['nullable', 'string', 'max:100']])['q'] ?? '';
        $matched = Word::language($lang)->search($search);

        return Inertia::render('Content/Curate', [
            'title' => 'Duyệt nghĩa tiếng Việt',
            // Từ bị báo sai nghĩa đứng đầu, rồi tới từ chưa duyệt, và từ sắp học lên trước nữa: duyệt tới đâu dùng tới đó.
            // Để trong closure cho lần lưu từng dòng khỏi phải tải lại cả danh sách.
            'words' => fn () => (clone $matched)
                ->orderByRaw('case when reported_at is not null then 0 when reviewed_at is null then 1 else 2 end')
                ->learningOrder()->limit(self::CURATE_PAGE)->get()
                ->map(fn (Word $w) => $w->toPayload())->values(),
            'total' => fn () => $matched->count(),
            // Còn chờ duyệt trong những từ khớp ô tìm kiếm, và trong cả kho.
            'waiting' => fn () => (clone $matched)->unreviewed()->count(),
            'allCount' => fn () => Word::language($lang)->count(),
            'pending' => fn () => Word::language($lang)->unreviewed()->count(),
            'levels' => Progress::levels($lang),
        ]);
    }

    /** Người học báo nghĩa sai ngay trên thẻ: từ quay lại đầu hàng chờ duyệt. */
    public function report(string $lang, Word $word): RedirectResponse
    {
        abort_unless($word->language === $lang, 404);

        $word->update(['reported_at' => now(), 'reviewed_at' => null]);

        return back();
    }

    /** Duyệt cả loạt, giữ nguyên nghĩa đang có. */
    public function approveMany(Request $request, string $lang): RedirectResponse
    {
        $ids = $request->validate([
            'ids' => ['required', 'array', 'max:200'],
            'ids.*' => ['integer'],
        ])['ids'];

        Word::language($lang)->unreviewed()->whereIn('id', $ids)
            ->update(['reviewed_at' => now()->toDateString(), 'reported_at' => null]);

        return back();
    }

    /** Lưu nghĩa tiếng Việt đã đọc lại. Gate 'curate' chặn ở tầng route. */
    public function approve(Request $request, string $lang, Word $word): RedirectResponse
    {
        abort_unless($word->language === $lang, 404);

        $data = $request->validate([
            'meaningVi' => ['required', 'string', 'max:255'],
            'reviewed' => ['required', 'boolean'],
        ]);

        $word->update([
            'meaning_vi' => trim($data['meaningVi']),
            'reviewed_at' => $data['reviewed'] ? now()->toDateString() : null,
            // Đọc lại rồi thì lời báo sai coi như đã xử lý.
            'reported_at' => $data['reviewed'] ? null : $word->reported_at,
        ]);

        if ($word->wasChanged('meaning_vi')) {
            (new ExerciseBuilder($lang, $word->level_id))->refreshWord($word);
        }

        return back();
    }
}
