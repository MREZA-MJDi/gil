@extends('layouts.app')
@section('title', 'رزرو میز | '.$settings->name)
@section('content')
<section class="section">
  <div class="container" data-reserve-page>
    <div class="head"><div><h1 style="font-size:clamp(30px,5vw,48px)">درخواست رزرو میز</h1><p>زمان و تعداد مهمان‌ها را انتخاب کن؛ درخواست پس از بررسی ظرفیت مجموعه تأیید می‌شود.</p></div></div>
    @auth
      <p class="muted">درخواست برای {{ auth()->user()->name }} · {{ auth()->user()->phone }}</p>
    @else
      <p class="muted">پس از تکمیل فرم، برای ادامه وارد حساب کاربری شو؛ اطلاعات فرم حفظ می‌شود.</p>
    @endauth
    @if(!empty($media['reservation_cover']['url']) || !empty($media['gallery_1']['url']))
      <div class="reservation-cover">
        <img src="{{ $media['reservation_cover']['url'] ?? $media['gallery_1']['url'] }}" alt="{{ $media['reservation_cover']['alt_text'] ?? $media['gallery_1']['alt_text'] ?? $settings->name }}" loading="lazy">
      </div>
    @endif
    <form class="reservation-form" method="POST" action="{{ auth()->check() ? route('public.reservations.store') : route('public.reservations.draft') }}" data-public-reservation data-guest="{{ auth()->guest() ? '1' : '0' }}">
      @csrf
      <input type="hidden" name="idempotency_key" value="{{ old('idempotency_key', \Illuminate\Support\Str::random(40)) }}">
      <div class="honeypot" aria-hidden="true"><label>وب‌سایت <input name="website" tabindex="-1" autocomplete="off"></label></div>
      @if($errors->any())<div class="form-errors" role="alert"><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif
      <div class="reservation-grid">
        <label class="field"><span>تاریخ شمسی و ساعت</span>
          <div class="date-time" data-jalali-datetime data-min="{{ now(config('app.timezone'))->addMinutes(30)->format('Y-m-d\\TH:i') }}">
            <input type="hidden" name="starts_at" value="{{ old('starts_at') }}" data-jalali-value>
            <div class="date-shell">
              <button type="button" class="date-trigger" data-jalali-trigger aria-haspopup="dialog" aria-expanded="false">انتخاب تاریخ شمسی</button>
              <div class="jalali-calendar-popover" data-jalali-calendar role="dialog" aria-label="انتخاب تاریخ شمسی" hidden>
                <div class="jalali-calendar-heading"><button type="button" data-jalali-prev aria-label="ماه قبل">‹</button><strong data-jalali-month></strong><button type="button" data-jalali-next aria-label="ماه بعد">›</button></div>
                <div class="jalali-calendar-weekdays"><span>ش</span><span>ی</span><span>د</span><span>س</span><span>چ</span><span>پ</span><span>ج</span></div>
                <div class="jalali-calendar-days" data-jalali-days></div>
              </div>
            </div>
            <input type="time" data-jalali-time required value="{{ old('starts_at') ? substr((string)old('starts_at'),11,5) : '18:00' }}" aria-label="ساعت رزرو">
          </div>
        </label>
        <div class="field"><span>تعداد مهمان</span><input type="hidden" name="party_size" value="{{ old('party_size',2) }}" required>
          <div class="chips" data-reservation-chip-group data-field="party_size">
            @foreach([1,2,3,4,5,6,8,10] as $count)
              <button type="button" class="chip {{ (int)old('party_size',2)===$count?'act':'' }}" data-reservation-chip data-value="{{ $count }}" aria-pressed="{{ (int)old('party_size',2)===$count?'true':'false' }}">{{ number_format($count) }} نفر</button>
            @endforeach
          </div>
        </div>
        <div class="field"><span>نوع درخواست</span><input type="hidden" name="purpose" value="{{ old('purpose','table') }}" required>
          <div class="chips" data-reservation-chip-group data-field="purpose">
            @foreach(['table'=>'میز','birthday'=>'تولد','consultation'=>'مشاوره','private_event'=>'مراسم','catering'=>'کترینگ'] as $value=>$label)
              <button type="button" class="chip {{ old('purpose','table')===$value?'act':'' }}" data-reservation-chip data-value="{{ $value }}" aria-pressed="{{ old('purpose','table')===$value?'true':'false' }}">{{ $label }}</button>
            @endforeach
          </div>
        </div>
        <label class="field"><span>مدت حضور</span><select name="duration_minutes" required>
          @foreach([60=>'۱ ساعت',90=>'۱ ساعت و نیم',120=>'۲ ساعت',180=>'۳ ساعت',240=>'۴ ساعت',360=>'۶ ساعت'] as $value=>$label)
            <option value="{{ $value }}" @selected(old('duration_minutes',90)==$value)>{{ $label }}</option>
          @endforeach
        </select></label>
        <label class="field"><span>ایمیل (اختیاری)</span><input type="email" name="email" value="{{ old('email',auth()->user()?->email) }}" maxlength="150" autocomplete="email"></label>
        <label class="field"><span>نام مناسبت (اختیاری)</span><input name="occasion_name" value="{{ old('occasion_name') }}" maxlength="150"></label>
        <label class="field"><span>بودجه حدودی (اختیاری، {{ $settings->currency_label }})</span><input type="number" name="estimated_budget" value="{{ old('estimated_budget') }}" min="0" max="1000000000000" step="10000"></label>
        <label class="field"><span>توضیحات (اختیاری)</span><textarea name="notes" rows="3" maxlength="1000">{{ old('notes') }}</textarea></label>
      </div>
      <button class="btn btn-primary" type="submit" data-reserve-submit>{{ auth()->guest() ? 'ادامه و ورود به حساب' : 'ثبت درخواست رزرو' }}</button>
      <p class="reserve-message" data-reserve-message role="status" aria-live="polite"></p>
      <div class="reserve-success" data-reserve-success hidden role="status"><b>درخواستت ثبت شد.</b><p>کد پیگیری: <strong data-reserve-reference></strong></p><small>وضعیت فعلی: در انتظار تأیید مجموعه.</small><a href="{{ route('customer.dashboard') }}">مشاهده رزروها</a><button type="button" data-reserve-new>ثبت درخواست دیگر</button></div>
    </form>
  </div>
</section>
@endsection
