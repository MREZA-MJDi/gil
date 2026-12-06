<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Product;
use App\Models\RestaurantTable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RestaurantCatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $catalog = [
                'نوشیدنی گرم' => ['اسپرسو', 'لاته', 'چای سیاه'],
                'دمنوش' => ['دمنوش به‌لیمو', 'دمنوش گل‌گاوزبان'],
                'غذای گیلانی' => ['میرزاقاسمی', 'باقلاقاتق', 'کته گیلانی'],
            ];
            foreach ($catalog as $name => $products) {
                $category = $this->insert(Category::class, ['name' => $name], ['is_active' => true]);
                foreach ($products as $product) {
                    $this->insert(Product::class, ['category_id' => $category->id, 'name' => $product], [
                        'status' => 'inactive', 'base_price' => 0,
                    ]);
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

    private function insert(string $model, array $identity, array $defaults): \Illuminate\Database\Eloquent\Model
    {
        $key = 'catalog:'.sha1($model.serialize($identity));
        $existing = $model::where('seed_key', $key)->first() ?? $model::where($identity)->first();
        if ($existing) {
            return $existing;
        }
        return $model::create($identity + $defaults + ['seed_key' => $key]);
    }
}
