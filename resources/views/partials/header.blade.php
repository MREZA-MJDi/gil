<header class="nav" id="hdr"><div class="wrap">
  <a href="{{ route('home') }}#home" class="brand">@if(!empty($media['brand_logo']['url']))<img src="{{ $media['brand_logo']['url'] }}" alt="{{ $media['brand_logo']['alt_text'] ?: ($settings->name ?? 'خانه گیلاسی') }}" style="width:42px;height:42px;object-fit:contain">@else<svg width="42" height="42"><use href="{{ route('home') }}#ch"/></svg>@endif<div>{{ $settings->name ?? 'خانه گیلاسی' }}<small>صبحونه و عصرونه سرا</small></div></a>
  <nav class="links">
    <a href="{{ route('home') }}#home" data-nav="home">خانه</a>
    <a href="{{ route('home') }}#menu" data-nav="menu">منو</a>
    <a href="{{ route('home') }}#specials" data-nav="specials">ناهار همکار</a>
    <a href="{{ route('home') }}#reserve" data-nav="reserve">رزرو میز</a>
    <a href="{{ route('home') }}#about" data-nav="about">درباره ما</a>
    <a href="{{ route('home') }}#table?t=7" data-nav="table">منوی میز (QR)</a>
  </nav>
  @php($profileUrl = auth()->check() ? (auth()->user()->is_admin ? route('admin.dashboard') : route('customer.dashboard')) : route('customer.login'))
  <a href="{{ $profileUrl }}" class="profile-link" data-nav="{{ auth()->check() ? 'account' : 'auth' }}">
    @include('partials.customer-icon')
    <span>{{ auth()->check() ? 'حساب کاربری' : 'ورود / ثبت‌نام' }}</span>
  </a>
  @auth
  <form method="POST" action="{{ auth()->user()->is_admin ? route('admin.logout') : route('customer.logout') }}" style="margin:0;flex-shrink:0">
    @csrf
    <button type="submit" class="profile-link" aria-label="خروج از حساب"><span aria-hidden="true">↪</span><span>خروج</span></button>
  </form>
  @endauth
  <a href="{{ route('home') }}#reserve" class="btn btn-p">🗓️ رزرو میز</a>
</div></header>
