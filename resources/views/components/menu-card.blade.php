@props(['item', 'order' => false, 'currencyLabel' => 'تومان'])
<article class="card" data-cat="{{ $item['cat'] }}" @if($order) data-product-card @endif>
  <div class="thumb">
    @if(!empty($item['image_url']))
      <img src="{{ $item['image_url'] }}" alt="{{ $item['name'] }}" loading="lazy">
    @else
      <span class="image-fallback" aria-label="تصویر محصول ثبت نشده">تصویر ثبت نشده</span>
    @endif
  </div>
  <div class="body">
    <h3>{{ $item['name'] }}</h3>
    @if(!empty($item['desc']))<p>{{ $item['desc'] }}</p>@endif
    @if(!empty($item['category_name']))<small class="muted">{{ $item['category_name'] }}</small>@endif
    <div class="row">
      <span class="price">{{ number_format($item['price']) }} {{ $currencyLabel }}</span>
      @if($order)
        <label class="product-quantity">تعداد <input type="number" min="1" max="100" value="1" data-online-quantity aria-label="تعداد {{ $item['name'] }}"></label>
        <button type="button" class="add" data-add-online-product data-product-id="{{ $item['id'] }}" data-product-name="{{ $item['name'] }}" data-product-price="{{ $item['price'] }}">افزودن</button>
        <span data-item-status role="status"></span>
      @endif
    </div>
  </div>
</article>
