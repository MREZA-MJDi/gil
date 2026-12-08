@if(isset($authMode))
<section class="page" data-page="auth">
  <div class="wrap customer-auth">
    <div class="customer-auth-intro"><div class="customer-auth-art">@include('partials.customer-icon')<span aria-hidden="true">🍒</span></div><div class="phead"><span class="kicker">🍒 حساب کاربری</span><h1>{{ ($authMode ?? 'login') === 'register' ? 'ساخت حساب' : 'خوش برگشتی' }}</h1><p>{{ ($authMode ?? 'login') === 'register' ? 'اطلاعاتت را ثبت کن تا رزروها و سفارش‌هایت را پیگیری کنی.' : 'برای ادامه، شماره موبایل و رمز عبورت را وارد کن.' }}</p></div><div class="customer-perks"><span>🗓️ رزرو آسان میز</span><span>💬 ارتباط با مجموعه</span><span>🌿 تجربه شخصی</span></div></div>
    <div class="card customer-auth-card">
      @if(session()->has('reservation_draft'))<p class="note" role="status">اطلاعات رزروت حفظ شده؛ بعد از ورود یا ساخت حساب به فرم برمی‌گردی.</p>@endif
      @if($errors->any())<div class="note" role="alert">{{ $errors->first() }}</div>@endif
      @if(($authMode ?? 'login') === 'register')
        <form method="POST" action="{{ route('customer.register.store') }}" class="form customer-form">
          @csrf
          <label class="f">نام و نام خانوادگی<input class="inp" name="name" value="{{ old('name') }}" autocomplete="name" maxlength="150" required></label>
          <label class="f">شماره موبایل<input class="inp" type="tel" name="phone" value="{{ old('phone') }}" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="۰۹۱۲۰۰۰۰۰۰۰" required></label>
          <label class="f">ایمیل (اختیاری)<input class="inp" type="email" name="email" value="{{ old('email') }}" autocomplete="email" maxlength="190"></label>
          <label class="f">رمز عبور (حداقل ۱۴ نویسه)<input class="inp" type="password" name="password" autocomplete="new-password" minlength="14" required></label>
          <label class="f">تکرار رمز عبور<input class="inp" type="password" name="password_confirmation" autocomplete="new-password" minlength="14" required></label>
          <button class="btn btn-p" type="submit">ساخت حساب و ادامه</button>
        </form>
        <p class="muted" style="margin-top:18px">قبلاً حساب ساختی؟ <a href="{{ route('customer.login') }}">وارد شو</a></p>
      @else
        <form method="POST" action="{{ route('customer.login.store') }}" class="form customer-form">
          @csrf
          <label class="f">شماره موبایل<input class="inp" type="tel" name="phone" value="{{ old('phone') }}" inputmode="tel" autocomplete="username" dir="ltr" placeholder="۰۹۱۲۰۰۰۰۰۰۰" required></label>
          <label class="f">رمز عبور<input class="inp" type="password" name="password" autocomplete="current-password" placeholder="رمز عبور حساب" required></label>
          <label class="f"><span><input type="checkbox" name="remember" value="1"> مرا به خاطر بسپار</span></label>
          <button class="btn btn-p" type="submit">ورود به حساب</button>
        </form>
        <p class="muted" style="margin-top:18px">حساب نداری؟ <a href="{{ route('customer.register') }}">ثبت‌نام کن</a></p>
      @endif
      <a href="{{ route('home') }}" class="btn btn-g" style="margin-top:12px">بازگشت به سایت</a>
    </div>
  </div>
</section>
@endif
