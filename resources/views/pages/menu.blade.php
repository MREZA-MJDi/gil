@extends('layouts.app')
@section('title', 'منو | '.$site['brand']['name'])
@section('content')
<section class="section">
  <div class="container" data-menu>
    <div class="head"><div><h1 style="font-size:clamp(30px,5vw,48px)">منوی کامل</h1><p>از صبحانه‌ی سنتی تا برانچ، کیک و نوشیدنی‌های گیلاسی.</p></div></div>
    <div class="tools">
      <div class="chips" data-filters>
        <button class="chip" data-filter="all" aria-pressed="true">همه</button>
        @foreach ($site['cats'] as $key => $label)
          <button class="chip" data-filter="{{ $key }}" aria-pressed="false">{{ $label }}</button>
        @endforeach
      </div>
      <input class="search" type="search" data-search placeholder="جستجو: پنکیک، لاته، گیاهی" aria-label="جستجو در منو">
    </div>
    <div class="grid">@foreach ($site['menu'] as $item) <x-menu-card :item="$item" /> @endforeach</div>
  </div>
</section>
@endsection
