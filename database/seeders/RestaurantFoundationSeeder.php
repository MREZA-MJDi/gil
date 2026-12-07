<?php

namespace Database\Seeders;

use App\Models\RestaurantSetting;
use App\Models\RestaurantTable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class RestaurantFoundationSeeder extends Seeder
{
    /**
     * Seed only operator-configured foundation data.
     *
     * This seeder intentionally does not invent a catalogue, product prices,
     * ingredients, calories, stock balances, table counts or transaction history.
     * Existing operator-edited records are preserved.
     */
    public function run(): void
    {
        RestaurantSetting::query()->firstOrCreate(['singleton_key' => 'main'], [
            'name' => config('restaurant.name', 'خانه گیلاسی'),
            'phone' => config('restaurant.phone'),
            'address' => config('restaurant.address'),
            'currency_label' => config('restaurant.currency_label', 'تومان'),
            'tax_basis_points' => (int) config('restaurant.tax_basis_points', 0),
            'service_basis_points' => (int) config('restaurant.service_basis_points', 0),
            'receipt_footer' => config('restaurant.receipt_footer', 'از خرید شما سپاسگزاریم'),
            'paper_width' => (int) config('restaurant.paper_width', 80),
            'customer_menu_enabled' => (bool) config('restaurant.customer_menu_enabled', true),
            'online_orders_enabled' => (bool) config('restaurant.online_orders_enabled', true),
            'homepage_content' => [
                'hero_eyebrow' => 'به مجموعه خوش آمدید',
                'hero_title_line1' => 'طعم خوب،',
                'hero_title_line2' => 'حال خوب.',
                'hero_description' => 'برای یک قهوه کوتاه، یک وعده خوش‌طعم یا یک دورهمی دوست‌داشتنی؛ انتخاب و سفارش را ساده کرده‌ایم تا وقتت برای لذت‌بردن بماند.',
                'hero_primary_cta' => 'دیدن منو و سفارش',
                'hero_secondary_cta' => 'درخواست رزرو',
                'hero_badge_title' => 'با عشق پخته‌شده',
                'hero_badge_description' => 'از آشپزخانه تا میز تو',
                'showcase_eyebrow' => 'انتخاب‌های امروز',
                'showcase_title' => 'بهترین طعم‌ها برای تو',
                'showcase_description' => 'محصولات فعال و تصاویر ثبت‌شده در منوی مجموعه؛ برای دیدن جزئیات و سفارش، انتخابشان کن.',
            ],
        ]);

        foreach (config('restaurant.initial_table_names', []) as $tableName) {
            $tableName = trim((string) $tableName);
            if ($tableName === '') {
                continue;
            }

            // Keep a stable identity for environment-seeded tables so renaming or
            // deactivating a table in the dashboard is preserved on future seed runs.
            $seedKey = 'env-table:'.hash('sha256', $tableName);
            $table = RestaurantTable::query()->where('seed_key', $seedKey)->first();

            if (! $table) {
                // Attach a key to an existing table before creating anything, avoiding
                // a duplicate when an installation predates the seed_key column.
                $table = RestaurantTable::query()->where('name', $tableName)->first();

                if ($table) {
                    if (! $table->seed_key) {
                        $table->forceFill(['seed_key' => $seedKey])->save();
                    }

                    continue;
                }

                RestaurantTable::query()->create([
                    'seed_key' => $seedKey,
                    'name' => $tableName,
                    'token' => Str::random(48),
                    'is_active' => true,
                    'description' => null,
                ]);
            }
        }
    }
}
