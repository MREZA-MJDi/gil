<section class="page" data-page="specials">
  <div class="wrap">
    <div class="phead"><span class="kicker" style="color:var(--leaf)">🛍️ باشگاه همکاران پاساژ</span><h1>همکار جان، ناهارت با ما!</h1><p>هر روز یه غذای خونگی مخصوص همکارای پاساژ، با تخفیف ۱۵٪ و تحویل تا دم واحد. ۹ تا بخری، دهمی مهمون ما 🍒</p></div>

    <div class="club">
      <div>
        <div class="steps3">
          <div class="st3 rv"><b>۱</b><h4>شماره واحدت رو بزن</h4><p>یه بار ثبت کنی، دفعه‌های بعد یادمون می‌مونه.</p></div>
          <div class="st3 rv d1"><b>۲</b><h4>غذای امروز رو بردار</h4><p>منوی همکار هر روز عوض میشه.</p></div>
          <div class="st3 rv d2"><b>۳</b><h4>داغ‌داغ میاریم دم مغازه</h4><p>سر ساعتی که خودت گفتی.</p></div>
        </div>
      </div>
      <div class="rv d1">
        <div class="lcard">
          <div class="lt"><div><small>کارت همکار</small><h4>خانه گیلاسی</h4><small id="stampTxt">۶ از ۱۰ مهر</small></div><svg width="54" height="54"><use href="#ch"/></svg></div>
          <div class="stamps" id="stamps"></div>
        </div>
      </div>
    </div>

    <div class="sec" style="padding-bottom:30px">
      <div class="sh rv"><div><span class="kicker" style="color:var(--leaf)">📅 برنامه‌ی هفته</span><h2>منوی ناهار همکار</h2></div><p class="muted">امروز هایلایت شده</p></div>
      <div class="week rv" id="week"></div>
    </div>

    <div class="card rv" style="margin-bottom:60px">
      <h3 class="h2" style="font-size:24px;margin-bottom:6px">سفارش ناهار همکار</h3>
      <p class="muted" style="margin-bottom:18px">سفارش‌ها تا ساعت ۱۲ ظهر ثبت میشن.</p>
      <form class="form" id="colForm">
        <label class="f">شماره واحد / نام مغازه<input class="inp" name="unit" placeholder="مثلاً واحد ۱۸ – پوشاک نیلی" required></label>
        <label class="f">نام شما<input class="inp" name="name" placeholder="مثلاً سارا" required></label>
        <label class="f">شماره موبایل<input class="inp" name="phone" inputmode="tel" placeholder="۰۹۱۲۰۰۰۰۰۰۰" required></label>
        <label class="f">غذا<select class="inp" name="dish" id="colDishSel"></select></label>
        <label class="f">تعداد<select class="inp" name="cnt"><option>۱</option><option>۲</option><option>۳</option><option>۴</option><option>۵</option></select></label>
        <label class="f full">ساعت تحویل<div class="times" id="colTimes"></div></label>
        <button class="btn btn-l full" type="submit">ثبت سفارش و ارسال تا دم واحد 🛵</button>
      </form>
    </div>
  </div>
</section>
