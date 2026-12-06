# پچ بک‌اند انبار و رسپی

فایل‌ها را روی پروژه کپی کن و `php artisan migrate` بزن. دو route به فایل routes اضافه کن (کنار route های فعلی ادمین):

```php
Route::get('inventory-consumption', [RecipesController::class, 'consumption']);
// اگر route ذخیره رسپی را از قبل داری، همان را نگه دار و فقط مسیر را در
// resources/js/management/inventory-api.js (تابع recipePath) هماهنگ کن:
Route::put('products/{product}/recipe', [RecipesController::class, 'saveRecipe']);
```

تغییرات: واحد آزاد (use_unit, use_ratio, pack_label)، گزارش مصرف ماهانه، کش ۱۰ثانیه‌ای داشبورد، و مواد اولیه کم‌موجود در خروجی داشبورد.
