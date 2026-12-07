<footer class="site-footer">
  <div class="container">
    <div class="cols">
      <div><h4>{{ $site['brand']['name'] }}</h4><p>برای مشاهده منو، ثبت سفارش یا درخواست رزرو با ما در ارتباط باش.</p></div>
      <div><h4>دسترسی سریع</h4><ul><li><a href="{{ route('public.menu') }}">منو</a></li><li><a href="{{ route('public.reservations.create') }}">رزرو میز</a></li></ul></div>
      <div><h4>تماس</h4><ul>
        @if($settings->phone)<li><a href="tel:{{ preg_replace('/[^0-9+]/', '', $settings->phone) }}">{{ $settings->phone }}</a></li>@endif
        @if($settings->address)<li>{{ $settings->address }}</li>@endif
      </ul></div>
    </div>
    <small>© {{ $site['brand']['name'] }}</small>
  </div>
</footer>
