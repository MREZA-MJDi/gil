<footer>
  <div class="wrap">
    <div class="fgrid">
      <div><a href="#home" class="brand">@if(!empty($media['brand_logo']['url']))<img src="{{ $media['brand_logo']['url'] }}" alt="{{ $media['brand_logo']['alt_text'] ?: ($settings->name ?? 'خانه گیلاسی') }}" style="width:42px;height:42px;object-fit:contain">@else<svg width="42" height="42"><use href="#ch"/></svg>@endif<div>{{ $settings->name ?? 'خانه گیلاسی' }}<small>صبحونه و عصرونه سرا</small></div></a><p style="font-size:14px;opacity:.7;margin-top:12px;max-width:280px">یه گوشه‌ی دنج و گیلاسی وسط پاساژ. منتظرتیم!</p></div>
      <div><h5>صفحه‌ها</h5><ul><li><a href="#menu">منو</a></li><li><a href="#specials">ناهار همکار</a></li><li><a href="#reserve">رزرو میز</a></li><li><a href="#about">درباره ما</a></li></ul></div>
      <div><h5>ساعت کاری</h5><ul><li>شنبه تا پنج‌شنبه: ۸ تا ۲۲</li><li>جمعه: ۹ تا ۲۳</li><li>ناهار همکار: ۱۲ تا ۱۴</li></ul></div>
      <div><h5>ارتباط</h5><ul><li>☎️ {{ $settings->phone ?: '۰۲۱-۰۰۰۰۰۰۰۰' }}</li><li>📍 پاساژ [نام]، واحد [شماره]</li><li>📷 اینستاگرام: [آیدی]</li></ul></div>
    </div>
    <div class="fbot"><span>© خانه گیلاسی · همه‌ی حقوق محفوظه</span><span>ساخته‌شده با 🍒 و MREZA MJIDI</span></div>
  </div>
</footer>
