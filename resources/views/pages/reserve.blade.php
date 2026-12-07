<section class="page" data-page="reserve">
  @if(!empty($reservationReceived))<div class="wrap"><div class="card" role="status" style="padding:18px;margin-top:24px">درخواست رزرو با موفقیت ثبت شد؛ پس از بررسی ظرفیت با تو تماس می‌گیریم.</div></div>@endif
  <div class="wrap">
    <div class="phead"><span class="kicker">🗓️ رزرو آنلاین</span><h1>میزت رو از قبل نگه دار</h1><p>چهار قدم ساده؛ تأییدش با پیامک برات میاد.</p></div>
    <div class="rz" style="padding-bottom:60px">
      <div>
        <div class="rstep rv"><h3><i>۱</i>کدوم روز؟</h3><div class="dates" id="rDates"></div></div>
        <div class="rstep rv"><h3><i>۲</i>چه ساعتی؟</h3><div class="times" id="rTimes"></div></div>
        <div class="rstep rv"><h3><i>۳</i>چند نفر و کجا بشینید؟</h3>
          <div class="stepper" style="margin-bottom:16px"><button type="button" data-ppl="-1">−</button><b id="rPpl">۲ نفر</b><button type="button" data-ppl="1">+</button></div>
          <div class="areas" id="rAreas"></div></div>
        <div class="rstep rv"><h3><i>۴</i>مشخصات</h3>
          <div class="form">
            <label class="f">نام و نام خانوادگی<input class="inp" id="rName" placeholder="مثلاً مریم احمدی"></label>
            <label class="f">شماره موبایل<input class="inp" id="rPhone" inputmode="tel" placeholder="۰۹۱۲۰۰۰۰۰۰۰"></label>
            <label class="f full">مناسبت یا توضیح (اختیاری)<select class="inp" id="rOcc"><option>بدون مناسبت</option><option>🎂 تولد</option><option>💍 سالگرد</option><option>💼 جلسه کاری</option><option>👨‍👩‍👧 دورهمی خانوادگی</option></select></label>
          </div></div>
      </div>
      <aside class="summary rv d1">
        <h3>خلاصه‌ی رزرو 🍒</h3>
        <div class="ln"><span>روز</span><b id="sDate" class="e">انتخاب نشده</b></div>
        <div class="ln"><span>ساعت</span><b id="sTime" class="e">انتخاب نشده</b></div>
        <div class="ln"><span>تعداد</span><b id="sPpl">۲ نفر</b></div>
        <div class="ln"><span>محل نشستن</span><b id="sArea">فرقی نمی‌کنه</b></div>
        <button class="btn btn-p" id="rSubmit">تأیید و ثبت رزرو</button>
        <div class="note">تا ۱۵ دقیقه بعد از ساعت رزرو، میزت منتظرته.</div>
      </aside>
    </div>
  </div>
</section>
