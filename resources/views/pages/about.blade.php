@extends('layouts.app')
@section('title', 'درباره ما | '.$site['brand']['name'])
@section('content')
<section class="section">
  <div class="container split" style="align-items:center">
    <div>
      <h1 style="font-size:clamp(30px,5vw,48px)">خانه‌ای کوچک، با دلی بزرگ</h1>
      <p style="margin-top:18px;max-width:34em">خانه گیلاسی از یک آرزوی ساده شروع شد: جایی میان شلوغی پاساژ که صبح‌ها بوی نان تازه بدهد و عصرها بوی چای دارچینی. مرباها را خودمان می‌پزیم و نان را هر صبح تازه می‌گیریم.</p>
      <a href="{{ url('reserve') }}" class="btn btn-primary" style="margin-top:24px">مهمان ما باشید</a>
    </div>
    <div class="panel" style="display:grid;gap:14px">
      <div><b>خانگی</b><p class="muted">دستپخت واقعی، بدون میان‌بر.</p></div>
      <div><b>تازه</b><p class="muted">مواد اولیه همان روز.</p></div>
      <div><b>مهربان</b><p class="muted">اینجا همه همسایه‌ایم.</p></div>
    </div>
  </div>
</section>
@endsection
