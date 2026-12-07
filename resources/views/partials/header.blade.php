@php
  $links = ['/' => 'خانه', 'menu' => 'منو', 'specials' => 'ناهار همکار', 'reserve' => 'رزرو میز', 'about' => 'درباره ما'];
  $on = fn ($p) => request()->is($p === '/' ? '/' : $p.'*') ? 'page' : null;
@endphp
<header class="site-header">
  <div class="container">
    <a href="{{ url('/') }}" class="brand">
      <x-cherry width="40" height="40" />
      <span>{{ $site['brand']['name'] }}<small>{{ $site['brand']['tagline'] }}</small></span>
    </a>
    <nav class="nav" aria-label="منوی اصلی">
      @foreach ($links as $path => $label)
        <a href="{{ url($path) }}" @if ($on($path)) aria-current="page" @endif>{{ $label }}</a>
      @endforeach
    </nav>
    <a href="{{ url('reserve') }}" class="btn btn-primary">رزرو میز</a>
  </div>
</header>
<nav class="dock" aria-label="ناوبری موبایل">
  @foreach ($links as $path => $label)
    <a href="{{ url($path) }}" @if ($on($path)) aria-current="page" @endif>{{ $label }}</a>
  @endforeach
</nav>
