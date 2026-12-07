@extends('layouts.app')
@section('title', 'میز '.$table.' | '.$site['brand']['name'])
@section('bare', true)
@section('content')
<section class="section" style="padding-top:32px">
  <div class="container" data-table>
    <div class="head">
      <div><span class="status"><i></i> وصل به آشپزخانه</span>
        <h1 style="font-size:clamp(28px,5vw,44px);margin-top:12px">میز {{ $table }}</h1>
        <p>انتخاب کنید و ثبت کنید؛ سفارش مستقیم به آشپزخانه می‌رود.</p></div>
    </div>
    <div class="grid">@foreach ($site['menu'] as $item) <x-menu-card :item="$item" order /> @endforeach</div>
  </div>
</section>
<div class="cartbar" id="cartbar">
  <span><span data-cart-count>۰</span> آیتم · <span data-cart-total>۰ تومان</span></span>
  <button class="btn btn-light" style="min-height:40px">ثبت سفارش</button>
</div>
@endsection
