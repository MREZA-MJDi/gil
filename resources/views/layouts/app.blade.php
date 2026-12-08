<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>@yield('title', 'خانه گیلاسی | کافه رستوران قزوین')</title>
<link rel="icon" type="image/svg+xml" href="{{ asset('images/favicon.svg') }}">
<link rel="apple-touch-icon" href="{{ asset('images/apple-touch-icon.png') }}">
  <meta name="description" content="خانه گیلاسی، جایی برای صبح‌های خوب در مینودر قزوین.">
  <meta name="theme-color" content="#C8102E">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  @vite(['resources/js/app.js'])
</head>
<body data-initial-page="{{ $initialPage ?? 'home' }}">
  @include('partials.sprite')
  @include('partials.ticker')
  @include('partials.header')
  <main>@yield('content')</main>
  @include('partials.footer')
  @include('partials.bnav')
  <div class="cartbar" id="cartbar"><div class="cnt"><i id="cbCount">۰</i><div>آیتم · <b id="cbTotal">۰ تومان</b></div></div><button data-open="mCart">مشاهده سبد ←</button></div>
  @include('partials.modals')
</body>
</html>
