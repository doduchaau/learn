<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Đoạn {lang} của đường dẫn quyết định ngôn ngữ đang học.
 * Giá trị lạ thì nắn về ngôn ngữ mặc định, giữ nguyên phần còn lại của đường dẫn.
 */
class SetLearningLanguage
{
    public const SUPPORTED = ['zh', 'en'];

    public const DEFAULT = 'zh';

    public function handle(Request $request, Closure $next): Response
    {
        $lang = $request->route('lang');

        if (! in_array($lang, self::SUPPORTED, true)) {
            $rest = ltrim(substr($request->path(), strlen((string) $lang)), '/');

            return redirect('/'.self::DEFAULT.'/'.($rest !== '' ? $rest : 'today'));
        }

        app()->instance('learning.language', $lang);

        return $next($request);
    }
}
