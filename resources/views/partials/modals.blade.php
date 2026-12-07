<!-- ===== Modals ===== -->
<div class="modal" id="mPortion"><div class="sheet"><div class="grab"></div>
  <div class="hd"><h3>🍲 نگه داشتن آش</h3><button class="x" data-close>✕</button></div>
  <p class="muted" style="margin-bottom:16px">پرست تا ساعتی که انتخاب می‌کنی کنار گذاشته میشه.</p>
  <div class="fld"><label class="f">تعداد پرس</label><div class="stepper" style="margin-top:6px"><button type="button" data-pc="-1">−</button><b id="pcVal">۱ پرس</b><button type="button" data-pc="1">+</button></div></div>
  <div class="fld"><label class="f">کِی میای؟</label><div class="times" id="pTimes" style="margin-top:6px"></div></div>
  <div class="fld"><label class="f">اسمت<input class="inp" id="pName" placeholder="مثلاً علی"></label></div>
  <div class="fld"><label class="f">موبایل<input class="inp" id="pPhone" inputmode="tel" placeholder="۰۹۱۲۰۰۰۰۰۰۰"></label></div>
  <button class="btn btn-p" style="width:100%" id="pSubmit">نگهش دار 🙏</button>
</div></div>

<div class="modal" id="mCart"><div class="sheet"><div class="grab"></div>
  <div class="hd"><h3>🧺 سبد میز <span class="tN">۷</span></h3><button class="x" data-close>✕</button></div>
  <div id="cartBody"></div>
</div></div>

<div class="modal" id="mDone"><div class="sheet" style="text-align:center"><div class="grab"></div>
  <div class="done-ic">✓</div><h3 id="dTitle" style="font-size:22px;font-weight:900">ثبت شد!</h3><p id="dText" class="muted"></p>
  <div class="code" id="dCode"></div><br>
  <button class="btn btn-p" data-close style="min-width:180px">عالیه 🍒</button>
</div></div>

<div class="toast" id="toast"></div>
