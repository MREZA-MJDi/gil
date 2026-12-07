@extends('layouts.app')
@section('title', 'رزرو میز | '.$site['brand']['name'])
@section('content')
<section class="section">
  <div class="container" data-reserve>
    <div class="head"><div><h1 style="font-size:clamp(30px,5vw,48px)">میزتان را از قبل نگه دارید</h1><p>چهار انتخاب ساده؛ تأیید با پیامک می‌آید.</p></div></div>
    <div class="split">
      <div>
        <div class="panel"><h3>کدام روز؟</h3>
          <div class="options" data-pick="date">
            @foreach (['امروز', 'فردا', 'پس‌فردا'] as $d) <button type="button" class="opt" aria-pressed="false">{{ $d }}</button> @endforeach
          </div></div>
        <div class="panel"><h3>چه ساعتی؟</h3>
          <div class="options" data-pick="time">
            @foreach (['۹:۰۰', '۱۱:۳۰', '۱۴:۰۰', '۱۷:۰۰', '۲۰:۳۰'] as $t) <button type="button" class="opt" aria-pressed="false">{{ $t }}</button> @endforeach
          </div></div>
        <div class="panel"><h3>چند نفر و کجا؟</h3>
          <div class="options">
            <button type="button" class="opt" data-ppl="-1" aria-label="کمتر">−</button>
            <b class="opt" data-ppl-out>۲ نفر</b>
            <button type="button" class="opt" data-ppl="1" aria-label="بیشتر">+</button>
          </div>
          <div class="options" data-pick="area">
            @foreach (['کنار پنجره', 'بالکن', 'داخل سالن'] as $a) <button type="button" class="opt" aria-pressed="false">{{ $a }}</button> @endforeach
          </div></div>
        <div class="panel"><h3>مشخصات</h3>
          <div style="display:grid;gap:14px;margin-top:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
            <label class="field">نام و نام خانوادگی<input class="input" name="name" autocomplete="name"></label>
            <label class="field">شماره موبایل<input class="input" name="phone" inputmode="tel" autocomplete="tel"></label>
          </div></div>
      </div>
      <aside class="panel summary">
        <h3>خلاصه‌ی رزرو</h3>
        <dl>
          <dt>روز</dt><dd data-out="date">انتخاب نشده</dd>
          <dt>ساعت</dt><dd data-out="time">انتخاب نشده</dd>
          <dt>تعداد</dt><dd data-ppl-out>۲ نفر</dd>
          <dt>محل</dt><dd data-out="area">فرقی ندارد</dd>
        </dl>
        <button class="btn btn-primary" style="width:100%" data-submit>ثبت درخواست رزرو</button>
        <p class="muted" style="font-size:13px;margin-top:12px">تا ۱۵ دقیقه بعد از ساعت رزرو، میزتان نگه داشته می‌شود.</p>
      </aside>
    </div>
  </div>
</section>
@endsection
