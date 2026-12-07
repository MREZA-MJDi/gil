# خانه گیلاسی: پورت کامل و وفادار به دمو

همان ظاهر و محتوای دموی اصلی، فقط به ساختار `resources/` لاراول شکسته شده.
- `css/app.css`: CSS اصلی بدون تغییر، `js/app.js`: جاوااسکریپت اصلی بدون تغییر (ورودی Vite)
- `views/layouts/app.blade.php` و `views/partials/*` (sprite لوگو، ticker، header، footer، bnav، modals)
- `views/pages/*.blade.php`: صفحه‌ها (home، menu، specials، reserve، table، about)
- `views/site.blade.php`: همه‌ی صفحه‌ها را کنار هم می‌گذارد؛ یک route کافی است: `Route::view('/', 'site');`

فعلاً مثل دمو تک‌صفحه‌ای با هش (#menu) کار می‌کند. داده‌های نمونه در بالای `js/app.js` (MENU، WEEK، REVIEWS) هستند تا بعداً از کنترلر بیایند.
