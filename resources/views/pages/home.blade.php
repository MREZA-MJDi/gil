@extends('layouts.app')
@section('content')
@php($content = $settings->homepage_content ?? [])
<section class="hero">
  <div class="container">
    <div>
      <span class="status"><i></i> {{ $settings->name }}</span>
      <h1>{{ $content['hero_title_line1'] ?? 'طعم خوب،' }} <span>{{ $content['hero_title_line2'] ?? 'لحظه‌های بهتر' }}</span></h1>
      <p class="lead">{{ $content['hero_description'] ?? 'منوی مجموعه را ببین، غذای دلخواهت را انتخاب کن یا برای حضورت درخواست رزرو بفرست.' }}</p>
      <div class="actions">
        <a href="{{ route('public.menu') }}" class="btn btn-primary">{{ $content['hero_primary_cta'] ?? 'مشاهده منو' }}</a>
        <a href="{{ route('public.reservations.create') }}" class="btn btn-ghost">{{ $content['hero_secondary_cta'] ?? 'درخواست رزرو' }}</a>
      </div>
      @if($settings->phone || $settings->address)
      <div class="proof">
        @if($settings->phone)<div><b>تماس</b><span dir="ltr">{{ $settings->phone }}</span></div>@endif
        @if($settings->address)<div><b>نشانی</b><span>{{ $settings->address }}</span></div>@endif
        <div><b>{{ number_format($products->count()) }}</b><span>محصول قابل مشاهده در این بخش</span></div>
      </div>
      @endif
    </div>
    <div class="hero-art">
      <div class="disc"></div>
      @if(!empty($media['hero']['url']))
        <img src="{{ $media['hero']['url'] }}" alt="{{ $media['hero']['alt_text'] ?: $settings->name }}" loading="eager">
      @elseif($products->first()?->image_url)
        <img src="{{ $products->first()->image_url }}" alt="{{ $products->first()->name }}" loading="eager">
      @else
        <span class="hero-art-empty">{{ $settings->name }}</span>
      @endif
    </div>
  </div>
</section>
@if($products->isNotEmpty())
<section class="section">
  <div class="container">
    <div class="head">
      <div><h2>{{ $content['showcase_title'] ?? 'از منوی مجموعه' }}</h2><p>{{ $content['showcase_description'] ?? 'محصولات فعال و قابل سفارش مجموعه.' }}</p></div>
      <a href="{{ route('public.menu') }}" class="btn btn-ghost">مشاهده همه</a>
    </div>
    <div class="grid">@foreach($products as $product)
      <x-menu-card :item="$site['menu'][$loop->index]" />
    @endforeach</div>
  </div>
</section>
@endif
@if($categories->isNotEmpty())
<section class="section" style="padding-top:0">
  <div class="container">
    <div class="head"><div><h2>دسته‌بندی منو</h2><p>انتخاب مستقیم از دسته‌بندی‌های فعال.</p></div></div>
    <div class="chips">
      @foreach($categories as $category)
        <a class="chip" href="{{ route('public.menu') }}#category-{{ $category->id }}">{{ $category->name }}</a>
      @endforeach
    </div>
  </div>
</section>
@endif
<section class="section" style="padding-top:0">
  <div class="container">
    <div class="flow">
      <div><h2>انتخاب و سفارش آسان</h2><a href="{{ route('public.menu') }}" class="btn btn-light" style="margin-top:20px">رفتن به منو</a></div>
      <ol>
        <li><div><b>منو را ببین</b><p>اطلاعات و قیمت محصولات از منوی فعال مجموعه نمایش داده می‌شود.</p></div></li>
        <li><div><b>انتخابت را انجام بده</b><p>محصول و افزودنی‌های موجود را به سبد اضافه کن.</p></div></li>
        <li><div><b>سفارش را ثبت کن</b><p>ثبت نهایی پس از اعتبارسنجی اطلاعات در سرور انجام می‌شود.</p></div></li>
      </ol>
    </div>
  </div>
</section>
@endsection
