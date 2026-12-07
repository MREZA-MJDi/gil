<section class="section" style="padding-top:0">
  <div class="container">
    <div class="head"><h2>کجا و کی پیدایمان کنید</h2></div>
    <div class="split" style="grid-template-columns:1fr 1fr">
      <div class="panel">
        <ul class="hours" data-hours-list>
          @foreach ($site['week'] as $i => $w)
            <li data-day="{{ $i }}"><span>{{ $w['d'] }}</span><span>{{ $site['hours'][$i][0] }} تا {{ $site['hours'][$i][1] }}</span></li>
          @endforeach
        </ul>
        <p class="muted" style="margin-top:14px">{{ $site['brand']['address'] }}<br>{{ $site['brand']['phone'] }}</p>
      </div>
      <div class="panel map"><x-cherry width="56" height="56" /><b>{{ $site['brand']['name'] }}</b><a href="#" class="btn btn-primary">مسیریابی</a></div>
    </div>
  </div>
</section>
