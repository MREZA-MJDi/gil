@extends('layouts.app')
@section('title', 'ناهار همکار | '.$site['brand']['name'])
@section('content')
<section class="section" data-colleague>
  <div class="container">
    <div class="head"><div><h1 style="font-size:clamp(30px,5vw,48px)">همکار جان، ناهارت با ما</h1>
      <p>هر روز یک غذای خانگی با ۱۵٪ تخفیف تا دم واحد. خرید نهم، دهمی مهمان ما.</p></div></div>

    <div class="week" data-week>
      @foreach ($site['week'] as $i => $w)
        <div class="day" data-day="{{ $i }}"><small>{{ $w['d'] }}</small><b>{{ $w['dish'] }}</b>
          <span>{{ $w['price'] ? number_format($w['price'] * .85).' تومان' : 'تعطیل' }}</span></div>
      @endforeach
    </div>

    <div class="split" style="margin-top:28px">
      <form class="panel" style="display:grid;gap:14px" onsubmit="return false" data-colform>
        <h2>سفارش ناهار</h2>
        <label class="field">شماره واحد یا نام مغازه<input class="input" name="unit" required></label>
        <label class="field">نام شما<input class="input" name="name" required autocomplete="name"></label>
        <div><b>ساعت تحویل</b>
          <div class="options" data-hours-pick>
            @foreach (['۱۲:۰۰', '۱۲:۳۰', '۱۳:۰۰', '۱۳:۳۰'] as $t) <button type="button" class="opt" aria-pressed="false">{{ $t }}</button> @endforeach
          </div></div>
        <button class="btn btn-primary" data-colsubmit>ثبت سفارش</button>
        <small class="muted">سفارش‌ها تا ساعت ۱۲ ظهر ثبت می‌شوند.</small>
      </form>
      <div class="panel card-stamp">
        <small>کارت همکار</small><h3>{{ $site['brand']['name'] }}</h3>
        <div class="stamps" data-stamps data-count="6">@for ($i = 0; $i < 10; $i++) <i></i> @endfor</div>
        <small data-stamp-txt></small>
      </div>
    </div>
  </div>
</section>
@endsection
