<!DOCTYPE html>
<html lang="vi" class="@php echo request()->cookie('theme') === 'dark' ? 'dark' : ''; @endphp">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="@php echo request()->cookie('theme') === 'dark' ? '#0e1117' : '#f7f6f2'; @endphp" />
    <meta name="description" content="Học từ vựng, ngữ pháp và luyện thi tiếng Trung, tiếng Anh — giải thích bằng tiếng Việt." />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <link rel="apple-touch-icon" href="/icon-180.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Học Trung · Anh" />
    <title inertia>Học tiếng Trung &amp; tiếng Anh</title>
    @viteReactRefresh
    @vite(['resources/js/app.tsx'])
    @inertiaHead
  </head>
  <body>
    @inertia
  </body>
</html>
