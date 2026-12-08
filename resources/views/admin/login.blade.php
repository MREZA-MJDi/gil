<!doctype html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#30261f">
    <title>ورود مدیریت | {{ config('restaurant.name', 'خانه گیلاسی') }}</title>
<link rel="icon" type="image/svg+xml" href="{{ asset('images/favicon.svg') }}">
<link rel="apple-touch-icon" href="{{ asset('images/apple-touch-icon.png') }}">
    @vite(['resources/css/auth-entry.css'])
</head>
<body class="admin-auth-body">
    <main class="auth-layout">
        <section class="auth-brand-panel">
            <div class="auth-brand-top">
                <span class="auth-mark">گ</span>
                <span><b>{{ config('restaurant.name', 'خانه گیلاسی') }}</b><small>GIL · MANAGEMENT</small></span>
            </div>
            <div class="auth-brand-copy">
                <span class="auth-brand-kicker">STAFF ACCESS</span>
                <h2>مدیریت مجموعه،<br>از یک پیشخوان.</h2>
                <p>برای دسترسی به سفارش‌ها، صندوق، میزها و گزارش‌های مجموعه وارد حساب مدیریتی شوید.</p>
            </div>
            <div class="auth-brand-foot"><i></i><span>دسترسی امن کارکنان</span></div>
        </section>

        <section class="auth-form-panel">
            <header class="auth-form-heading">
                <span class="eyebrow">پنل مدیریت</span>
                <h1>خوش آمدید</h1>
                <p>شماره موبایل مدیر و رمز عبور را وارد کنید.</p>
            </header>

            @if ($errors->any())
                <div class="auth-error" role="alert">{{ $errors->first() }}</div>
            @endif

            <form class="auth-form" method="POST" action="{{ route('admin.login.store') }}">
                @csrf
                <label class="auth-label" for="admin-phone">شماره موبایل</label>
                <div class="auth-input-wrap">
                    <input class="auth-input" id="admin-phone" type="tel" name="phone" value="{{ old('phone') }}"
                        inputmode="tel" autocomplete="username" dir="ltr" placeholder="۰۹۱۲۱۲۳۴۵۶۷" required autofocus>
                </div>

                <label class="auth-label" for="admin-password">رمز عبور</label>
                <div class="auth-input-wrap">
                    <input class="auth-input" id="admin-password" type="password" name="password"
                        autocomplete="current-password" placeholder="رمز عبور حساب مدیریت" required>
                </div>

                <label class="auth-check-line">
                    <input type="checkbox" name="remember" value="1">
                    مرا به خاطر بسپار
                </label>

                <button class="auth-submit" type="submit">ورود به پیشخوان <span aria-hidden="true">←</span></button>
            </form>

            <div class="auth-links">
                <a href="{{ route('home') }}">بازگشت به سایت</a>
                <span>دسترسی فقط برای حساب مدیر مجموعه</span>
            </div>
            <div class="auth-legal">اطلاعات ورود را در اختیار دیگران قرار ندهید.</div>
        </section>
    </main>
</body>
</html>
