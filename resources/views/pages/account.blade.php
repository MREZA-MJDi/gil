@if(isset($customer))
<section class="page" data-page="account">
  <div class="wrap customer-account">
    <div class="customer-profile-hero"><div class="customer-avatar">@include('partials.customer-icon')</div><div class="phead"><span class="kicker">🍒 حساب مشتری</span><h1>سلام، {{ $customer->name }}</h1><p>درخواست‌های رزرو، سفارش‌ها و پاسخ مجموعه را از اینجا پیگیری کن.</p><div class="customer-details">@if(!empty($customer->phone))<span dir="ltr">{{ $customer->phone }}</span>@endif @if(!empty($customer->email))<span dir="ltr">{{ $customer->email }}</span>@endif</div></div></div>
    <div class="customer-actions">
      <a class="btn btn-p" href="{{ route('public.reservations.create') }}">درخواست رزرو جدید +</a>
      <form method="POST" action="{{ route('customer.logout') }}">@csrf<button class="btn btn-g" type="submit">خروج</button></form>
    </div>
    <div class="customer-shortcuts"><a href="#customer-reservations"><span>🗓️</span>رزروهای من</a><a href="#customer-feedback"><span>💬</span>ثبت بازخورد</a><a href="#customer-responses"><span>📨</span>پاسخ‌ها</a></div>
    <section class="sec customer-section" id="customer-reservations">
      <div class="sh"><div><span class="kicker">🗓️ پیگیری درخواست‌ها</span><h2>رزروهای من</h2></div></div>
      @forelse($reservations as $reservation)
        <article class="card" style="padding:20px;margin-bottom:14px">
          @php
            $statusValue = $reservation->status instanceof \BackedEnum ? $reservation->status->value : (string) $reservation->status;
            $statusLabel = match ($statusValue) { 'pending' => 'در انتظار بررسی', 'confirmed' => 'تأیید شده', 'arrived' => 'مراجعه ثبت شده', 'cancelled' => 'لغو شده', 'no_show' => 'عدم مراجعه', default => 'در حال بررسی' };
          @endphp
          <div class="row" style="justify-content:space-between;flex-wrap:wrap"><b>{{ $reservation->reference }}</b><span>{{ $statusLabel }}</span></div>
          <p><time data-jalali-display="{{ $reservation->starts_at?->format('Y-m-d H:i') }}">{{ $reservation->starts_at?->format('Y-m-d H:i') }}</time> · {{ number_format($reservation->party_size) }} نفر · {{ number_format($reservation->duration_minutes) }} دقیقه</p>
          @if($reservation->table)<p>میز: {{ $reservation->table->name }}</p>@endif
          @if($reservation->notes)<p>{{ $reservation->notes }}</p>@endif
        </article>
      @empty
        <div class="card" style="padding:24px">هنوز رزروی ثبت نکرده‌ای.</div>
      @endforelse
      {{ $reservations->links() }}
    </section>
    <section class="sec customer-section" id="customer-feedback">
      <div class="sh"><div><span class="kicker">💬 ارتباط با مجموعه</span><h2>ثبت بازخورد</h2></div></div>
      @if(session('status'))<p class="note" role="status">{{ session('status') }}</p>@endif
      <p class="muted">از اینکه تجربه‌ات را با ما در میان گذاشتی ممنونیم.</p>
      @if($errors->any())<p class="note" role="alert">{{ $errors->first() }}</p>@endif
      <div class="card" style="padding:24px">
        <form method="POST" action="{{ route('customer.feedback.store') }}" class="form">
          @csrf
          <label class="f">موضوع بازخورد<select class="inp" name="kind" required><option value="">انتخاب کن</option><option value="praise">قدردانی</option><option value="suggestion">پیشنهاد</option><option value="complaint">شکایت</option></select></label>
          <label class="f">سفارش مرتبط (اختیاری)<select class="inp" name="order_id"><option value="">بازخورد عمومی</option>@foreach($orders as $order)@if($order->customerFeedback->isEmpty())<option value="{{ $order->id }}">{{ $order->number }}</option>@endif @endforeach</select></label>
          <label class="f">امتیاز<select class="inp" name="rating" required><option value="">انتخاب امتیاز</option>@foreach([5,4,3,2,1] as $rating)<option value="{{ $rating }}">{{ $rating }} از ۵</option>@endforeach</select></label>
          <label class="f">توضیحات<textarea class="inp" name="message" rows="4" minlength="5" maxlength="5000" required></textarea></label>
          <button class="btn btn-p" type="submit">ارسال بازخورد</button>
        </form>
      </div>
    </section>
    <section class="sec customer-section" id="customer-responses">
      <div class="sh"><div><span class="kicker">📨 پیگیری پاسخ</span><h2>بازخوردهای من</h2></div></div>
      @forelse($feedback as $entry)
        <article class="card" style="padding:20px;margin-bottom:14px">@php $feedbackStatus = $entry->status instanceof \BackedEnum ? $entry->status->value : (string) $entry->status; $feedbackStatusLabel = match ($feedbackStatus) { 'new' => 'ثبت‌شده؛ در انتظار بررسی', 'in_progress' => 'در حال بررسی', 'resolved' => 'رسیدگی‌شده', 'closed' => 'بسته‌شده', default => 'در انتظار بررسی' }; @endphp<b>{{ $entry->kind }} · {{ number_format($entry->rating) }} از ۵</b><small>{{ $feedbackStatusLabel }}</small><p>{{ $entry->message }}</p>@if($entry->admin_response)<p><b>پاسخ مجموعه:</b> {{ $entry->admin_response }}</p>@else<p class="muted">در انتظار بررسی مجموعه</p>@endif</article>
      @empty
        <div class="card" style="padding:24px">هنوز بازخوردی ثبت نکرده‌ای.</div>
      @endforelse
      {{ $feedback->links() }}
    </section>
  </div>
</section>
@endif
