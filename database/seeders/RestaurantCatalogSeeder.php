<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RestaurantCatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            // Real printed menu. Prices must be confirmed by the operator.
            $catalog = [
                'نیمروها' => ['نیمرو آفتابی', 'نیمرو تو دل برو', 'نیمرو رفیق باز', 'نیمرو شیرین‌زبون'],
                'املت‌ها' => ['املت قرمز', 'املت شیطون', 'املت خجالتی', 'املت شاپوری', 'املت بی‌حاشیه'],
                'صبحانه سنتی' => ['عدسی خوش‌نشین', 'لوبیا خوش‌خوراک', 'خاگینه دل‌ستان', 'بشقاب سر به راه', 'بشقاب ایرانی'],
            ];

            foreach ($catalog as $categoryName => $products) {
                $category = $this->insert(Category::class, ['name' => $categoryName], ['is_active' => true]);
                foreach ($products as $index => $product) {
                    $identity = ['category_id' => $category->id, 'name' => $product];
                    $defaults = [
                        'status' => 'inactive',
                        'base_price' => 0,
                        'unit' => 'پرس',
                        'sort_order' => $index + 1,
                        // Null means the operator has not enabled per-product stock tracking.
                        'stock_quantity' => null,
                        'low_stock_threshold' => null,
                    ];
                    $this->insert(Product::class, $identity, $defaults);
                }
            }

        });
    }

    private function insert(string $model, array $identity, array $defaults): Model
    {
        $key = 'catalog:'.sha1($model.serialize($identity));
        $existing = $model::where('seed_key', $key)->first() ?? $model::where($identity)->first();
        if ($existing) {
            if (! $existing->seed_key) {
                $existing->forceFill(['seed_key' => $key])->save();
            }
            return $existing;
        }

        return $model::create($identity + $defaults + ['seed_key' => $key]);
    }
}
