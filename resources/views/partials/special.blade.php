@php $sp = $site['special']; $sold = $sp['total'] - $sp['left']; @endphp
<section class="section" style="padding-top:0">
  <div class="container">
    <div class="special" data-special data-until="{{ $sp['until'] }}">
      <div>
        <span class="tag-solid">فقط امروز</span>
        <h2 style="margin-block:10px 6px">{{ $sp['name'] }}</h2>
        <p class="muted">{{ $sp['desc'] }}</p>
        <div class="meter" role="progressbar" aria-valuenow="{{ $sold }}" aria-valuemax="{{ $sp['total'] }}"><i style="width:{{ $sold / $sp['total'] * 100 }}%"></i></div>
        <small><b>{{ $sp['left'] }} پرس مانده</b> از {{ $sp['total'] }} پرس</small>
      </div>
      <div class="special-side">
        <div class="count" data-count aria-live="off">۰۰:۰۰:۰۰</div>
        <small>تا پایان سرو ({{ $sp['until'] }})</small>
        <div class="price" style="font-size:22px">{{ number_format($sp['price']) }} <s class="muted" style="font-weight:400">{{ number_format($sp['old']) }}</s></div>
        <a href="{{ url('reserve') }}" class="btn btn-primary">یک پرس برایم نگه دارید</a>
      </div>
    </div>
  </div>
</section>
