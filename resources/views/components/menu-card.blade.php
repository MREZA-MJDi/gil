@props(['item', 'order' => false])
<article class="card" data-cat="{{ $item['cat'] }}">
  <div class="thumb">
    <x-cherry />
    @if ($item['tag']) <span class="tag">{{ $item['tag'] }}</span> @endif
  </div>
  <div class="body">
    <h3>{{ $item['name'] }}</h3>
    <p>{{ $item['desc'] }}</p>
    <div class="row">
      <span class="price">{{ number_format($item['price']) }} تومان</span>
      @if ($order)
        <button class="add" data-add="{{ $item['id'] }}" data-price="{{ $item['price'] }}">افزودن</button>
      @endif
    </div>
  </div>
</article>
