<?php

namespace Modules\Stats\Http\Controllers;

use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Stats\Services\Progress;

/** Tiến độ, chuỗi ngày học, so hai ngôn ngữ. */
class StatsController extends Controller
{
    public function index(string $lang): Response
    {
        return Inertia::render('Stats/Stats', [
            'title' => 'Thống kê',
            'stats' => Progress::dailyStats($lang),
            // Trang này so hai ngôn ngữ nên cần tiến độ của cả hai.
            'progress' => Progress::bothLanguages(),
            'levels' => Progress::levels($lang),
        ]);
    }
}
