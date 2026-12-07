@php
  $links = ['/' => 'خانه', '/menu' => 'منو', '/reserve' => 'رزرو میز'];
  $current = request()->path();
@endphp
<header class="site-header">
  <div class="container">
    <a href="{{ route('home') }}" class="brand">
      <x-cherry width="40" height="40" />
      <span>{{ $site['brand']['name'] }}</span>
    </a>
    <nav class="nav" aria-label="منوی اصلی">
      @foreach ($links as $path => $label)
        <a href="{{ $path }}" @if(($path === '/' && $current === '/') || ($path !== '/' && request()->is(ltrim($path,'/').'*'))) aria-current="page" @endif>{{ $label }}</a>
      @endforeach
    </nav>
    <a href="{{ route('public.reservations.create') }}" class="btn btn-primary">رزرو میز</a>
  </div>
</header>
<nav class="dock" aria-label="ناوبری موبایل">
  @foreach ($links as $path => $label)
    <a href="{{ $path }}" @if(($path === '/' && $current === '/') || ($path !== '/' && request()->is(ltrim($path,'/').'*'))) aria-current="page" @endif>{{ $label }}</a>
  @endforeach
</nav>
