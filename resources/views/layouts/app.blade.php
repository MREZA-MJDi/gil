<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <meta name="currency-label" content="{{ $settings->currency_label ?? 'تومان' }}">
  <title>@yield('title', $settings->name)</title>
  <meta name="description" content="@yield('description', $settings->name.'؛ منو، سفارش آنلاین و درخواست رزرو.')">
  <meta name="theme-color" content="#B80F2E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;900&display=swap" rel="stylesheet">
  @vite(['resources/js/app.js'])
</head>
<body>
  @include('partials.header')
  <main>@yield('content')</main>
  @unless (View::hasSection('bare')) @include('partials.footer') @endunless
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
</body>
</html>
