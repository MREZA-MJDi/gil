<header class="nav" id="hdr"><div class="wrap">
  <a href="#home" class="brand">@if(!empty($media['brand_logo']['url']))<img src="{{ $media['brand_logo']['url'] }}" alt="{{ $media['brand_logo']['alt_text'] ?: ($settings->name ?? 'خانه گیلاسی') }}" style="width:42px;height:42px;object-fit:contain">@else<svg width="42" height="42"><use href="#ch"/></svg>@endif<div>{{ $settings->name ?? 'خانه گیلاسی' }}<small>صبحونه و عصرونه سرا</small></div></a>
  <nav class="links">
    <a href="#home" data-nav="home">خانه</a>
    <a href="#menu" data-nav="menu">منو</a>
    <a href="#specials" data-nav="specials">ناهار همکار</a>
    <a href="#reserve" data-nav="reserve">رزرو میز</a>
    <a href="#about" data-nav="about">درباره ما</a>
    <a href="#table?t=7" data-nav="table">منوی میز (QR)</a>
  </nav>
  @php($profileUrl = auth()->check() ? (auth()->user()->is_admin ? route('admin.dashboard') : route('customer.dashboard')) : route('customer.login'))
  <a href="{{ $profileUrl }}" class="profile-link" aria-hidden="true" tabindex="-1" hidden>حساب کاربری</a>
  <a href="#reserve" class="btn btn-p">🗓️ رزرو میز</a>
</div></header>
