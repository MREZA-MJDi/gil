@extends('layouts.app')
@section('title', 'منو | '.$settings->name)
@section('content')
<section class="section">
  <div class="container" data-menu data-public-ordering data-order-endpoint="{{ route('public.orders.store') }}">
    <div class="head"><div><h1 style="font-size:clamp(30px,5vw,48px)">منوی {{ $settings->name }}</h1><p>محصولات فعال، قیمت‌ها و تصاویر ثبت‌شده در پنل مجموعه.</p></div></div>
    @if(!empty($media['menu_cover']['url']))
      <div class="menu-cover"><img src="{{ $media['menu_cover']['url'] }}" alt="{{ $media['menu_cover']['alt_text'] ?: 'منوی '.$settings->name }}" loading="eager"></div>
    @endif
    <div class="tools">
      <div class="chips" data-filters>
        <button class="chip" data-filter="all" aria-pressed="true">همه</button>
        @foreach($site['cats'] as $key => $label)
          <button class="chip" data-filter="{{ $key }}" aria-pressed="false">{{ $label }}</button>
        @endforeach
      </div>
      <input class="search" type="search" data-search placeholder="جستجو در محصولات" aria-label="جستجو در منو">
    </div>
    @forelse($categories as $category)
      <section id="category-{{ $category->id }}" class="menu-category">
        <div class="head"><h2>{{ $category->name }}</h2></div>
        <div class="grid">
          @foreach($category->products as $product)
            @php($item = ['id'=>(int)$product->id,'cat'=>(string)$category->id,'category_name'=>$category->name,'name'=>$product->name,'desc'=>$product->description,'price'=>(int)$product->base_price,'image_url'=>$product->image_url])
            <article class="card" data-cat="{{ $category->id }}" data-product-card>
              <div class="thumb">
                @if($product->image_url)<img src="{{ $product->image_url }}" alt="{{ $product->name }}" loading="lazy">@else<span class="image-fallback">تصویر ثبت نشده</span>@endif
              </div>
              <div class="body">
                <h3>{{ $product->name }}</h3>
                @if($product->description)<p>{{ $product->description }}</p>@endif
                @if($product->ingredients)<small class="muted">ترکیبات: {{ $product->ingredients }}</small>@endif
                @if(is_array($product->allergens) && count($product->allergens))<small class="muted">حساسیت‌زا: {{ implode('، ', $product->allergens) }}</small>@endif
                @if(is_array($product->dietary_tags) && count($product->dietary_tags))<div class="product-tags">@foreach($product->dietary_tags as $tag)<span>{{ $tag }}</span>@endforeach</div>@endif
                @if($product->options->isNotEmpty())
                  <div class="product-options"><b>افزودنی‌ها و انتخاب‌ها</b>
                    @foreach($product->options as $option)
                      @php($type = $option->type instanceof \BackedEnum ? $option->type->value : (string)$option->type)
                      <label><input type="{{ $type === 'size' ? 'radio' : 'checkbox' }}" @if($type === 'size') name="size-{{ $product->id }}" @endif data-online-option="{{ $option->id }}" data-option-type="{{ $type }}" data-option-name="{{ $option->name }}" data-option-price="{{ (int)$option->price }}"><span>{{ $option->name }}</span><small>@if($option->price>0)+{{ number_format($option->price) }} {{ $settings->currency_label }}@else رایگان @endif</small></label>
                    @endforeach
                  </div>
                @endif
                <div class="row">
                  <span class="price">{{ number_format($product->base_price) }} {{ $settings->currency_label }}</span>
                  <label class="product-quantity">تعداد <input type="number" min="1" max="100" value="1" data-online-quantity aria-label="تعداد {{ $product->name }}"></label>
                  <button type="button" class="add" data-add-online-product data-product-id="{{ $product->id }}" data-product-name="{{ $product->name }}" data-product-price="{{ (int)$product->base_price }}">افزودن</button>
                </div>
                <span data-item-status role="status"></span>
              </div>
            </article>
          @endforeach
        </div>
      </section>
    @empty
      <div class="empty-state"><b>در حال حاضر محصول فعالی برای نمایش وجود ندارد.</b><p>اطلاعات منو از پنل مدیریت مجموعه به‌روزرسانی می‌شود.</p></div>
    @endforelse
    <section class="order-cart" id="online-cart">
      <div class="head"><div><h2>سبد سفارش</h2><p>قیمت نهایی در سرور محاسبه و اعتبارسنجی می‌شود.</p></div></div>
      <div id="online-cart-empty" class="cart-empty">هنوز محصولی انتخاب نشده است.</div>
      <div id="online-cart-items" class="cart-items" aria-live="polite"></div>
      <div class="cart-total"><span>جمع تقریبی</span><strong id="online-cart-total">۰ {{ $settings->currency_label }}</strong></div>
      <form hidden id="online-checkout-form" action="{{ route('public.orders.store') }}" method="POST">
        @csrf
        <div class="cart-fields">
          <label>نام و نام خانوادگی<input name="customer_name" maxlength="150" autocomplete="name" required></label>
          <label>شماره تماس<input name="customer_phone" type="tel" inputmode="tel" dir="ltr" maxlength="30" autocomplete="tel" required></label>
          <label class="cart-field-wide">توضیحات<textarea name="customer_note" rows="3" maxlength="2000"></textarea></label>
          <label class="cart-field-wide">روش پرداخت<select name="payment_preference"><option value="at_counter">پرداخت هنگام دریافت</option><option value="cash">نقدی</option><option value="card_terminal">کارت‌خوان</option></select></label>
        </div>
        <button type="submit" id="online-checkout-submit" disabled>ثبت سفارش</button>
        <p id="online-checkout-message" role="status" aria-live="polite"></p>
      </form>
      <section class="kg-order-success" id="online-order-success" hidden aria-live="polite">
        <strong>سفارش با موفقیت ثبت شد.</strong><p>کد پیگیری: <b data-online-order-number></b></p><p>مبلغ: <b data-online-order-total></b></p><button type="button" data-online-new-order>سفارش جدید</button>
      </section>
    </section>
  </div>
</section>
@endsection
