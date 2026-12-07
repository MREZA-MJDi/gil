<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Product;
use App\Models\RestaurantTable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RestaurantCatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            // Optional starter catalogue for a fresh/demo installation. These are
            // editable examples, not operator sales or real inventory transactions.
            $catalog = [
                'نوشیدنی گرم' => [
                    ['name' => 'اسپرسو', 'price' => 85000],
                    ['name' => 'لاته', 'price' => 145000],
                    ['name' => 'چای سیاه', 'price' => 55000],
                ],
                'دمنوش' => [
                    ['name' => 'دمنوش به‌لیمو', 'price' => 75000],
                    ['name' => 'دمنوش گل‌گاوزبان', 'price' => 85000],
                ],
                'غذای گیلانی' => [
                    ['name' => 'میرزاقاسمی', 'price' => 235000],
                    ['name' => 'باقلاقاتق', 'price' => 245000],
                    ['name' => 'کته گیلانی', 'price' => 95000],
                ],
            ];

            foreach ($catalog as $categoryName => $products) {
                $category = $this->insert(Category::class, ['name' => $categoryName], ['is_active' => true]);
                foreach ($products as $index => $product) {
                    $identity = ['category_id' => $category->id, 'name' => $product['name']];
                    $defaults = [
                        'status' => 'active',
                        'base_price' => $product['price'],
                        'unit' => 'عدد',
                        'sort_order' => $index + 1,
                        // Null means the operator has not enabled per-product stock tracking.
                        'stock_quantity' => null,
                        'low_stock_threshold' => null,
                    ];
                    $this->insert(Product::class, $identity, $defaults);
                }
            }

            foreach (['قهوه' => 'g', 'شیر' => 'ml', 'چای سیاه' => 'g', 'به‌لیمو' => 'g',
                'گل‌گاوزبان' => 'g', 'بادمجان' => 'g', 'تخم مرغ' => 'pcs', 'برنج' => 'g',
                'پاچ‌باقلا' => 'g', 'سیر' => 'g'] as $name => $unit) {
                $this->insert(Ingredient::class, ['name' => $name], [
                    'unit' => $unit, 'stock_quantity' => 0, 'cost_per_unit' => 0, 'is_active' => true,
                ]);
            }

            foreach (['میز ۱', 'میز ۲', 'میز ۳', 'میز ۴'] as $i => $name) {
                $this->insert(RestaurantTable::class, ['name' => $name], [
                    'token' => Str::random(48), 'seats' => 4, 'shape' => 'square',
                    'pos_x' => 8 + $i * 20, 'pos_y' => 12, 'is_active' => true,
                ]);
            }
        });
    }

    private function insert(string $model, array $identity, array $defaults): Model
    {
        $key = 'catalog:'.sha1($model.serialize($identity));
        $existing = $model::where('seed_key', $key)->first() ?? $model::where($identity)->first();
        if ($existing) {
            if ($model === Product::class
                && (int) $existing->base_price === 0
                && $existing->status->value === 'inactive') {
                $existing->forceFill($defaults + ['seed_key' => $key])->save();
            } elseif (! $existing->seed_key) {
                $existing->forceFill(['seed_key' => $key])->save();
            }
            return $existing;
        }

        return $model::create($identity + $defaults + ['seed_key' => $key]);
    }
}
