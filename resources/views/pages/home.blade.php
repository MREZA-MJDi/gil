@extends('layouts.app')
@section('content')
@php $picks = array_slice($site['menu'], 3, 4); @endphp

<section class="hero">
  <div class="container">
    <div>
      <span class="status" data-status data-hours='@json($site["hours"])'><i></i><span>…</span></span>
      <h1>صبحانه‌ی دلبر، <span>عصرانه‌ی گیلاسی</span></h1>
      <p class="lead">نان داغ، مربای آلبالوی خانگی و چای تازه‌دم، میان شلوغی پاساژ. سر میز QR را اسکن کنید و سفارش مستقیم به آشپزخانه می‌رود.</p>
      <div class="actions">
        <a href="{{ url('reserve') }}" class="btn btn-primary">رزرو میز در ۳۰ ثانیه</a>
        <a href="{{ url('menu') }}" class="btn btn-ghost">دیدن منو</a>
      </div>
      <div class="proof">
        <div><b>+۴۰</b><span>آیتم خانگی در منو</span></div>
        <div><b>۴٫۹</b><span>امتیاز مهمان‌ها</span></div>
        <div><b>QR</b><span>سفارش از سر میز</span></div>
      </div>
    </div>
    <div class="hero-art">
      <div class="disc"></div>
      <x-cherry />
      <span class="tag a">پنکیک گیلاس و خامه</span>
      <span class="tag b">ناهار همکار با ۱۵٪ تخفیف</span>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="head">
      <div><h2>چیزهایی که همه سراغشان را می‌گیرند</h2></div>
      <a href="{{ url('menu') }}" class="btn btn-ghost">همه‌ی منو</a>
    </div>
    <div class="grid">@foreach ($picks as $item) <x-menu-card :item="$item" /> @endforeach</div>
  </div>
</section>

@include('partials.special')

<section class="section" style="padding-top:0">
  <div class="container">
    <div class="flow">
      <div>
        <h2>از اسکن تا سفارش، کمتر از یک دقیقه</h2>
        <a href="{{ url('table/7') }}" class="btn btn-light" style="margin-top:20px">منوی میز را امتحان کنید</a>
      </div>
      <ol>
        <li><div><b>QR روی میز را اسکن کنید</b><p>بدون دانلود اپلیکیشن، منو در مرورگر باز می‌شود.</p></div></li>
        <li><div><b>آیتم‌ها را انتخاب کنید</b><p>قیمت‌ها همیشه به‌روز است.</p></div></li>
        <li><div><b>ثبت کنید و منتظر بمانید</b><p>سفارش مستقیم به آشپزخانه می‌رسد.</p></div></li>
      </ol>
    </div>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="container">
    <div class="head"><h2>از زبان مهمان‌ها</h2></div>
    <div class="quotes">
      @foreach ($site['reviews'] as $r)
        <figure class="quote"><q>{{ $r['t'] }}</q><small>{{ $r['n'] }}، {{ $r['w'] }}</small></figure>
      @endforeach
    </div>
  </div>
</section>
@include('partials.visit')
@endsection
