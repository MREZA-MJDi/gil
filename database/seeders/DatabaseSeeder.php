<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            AdminUserSeeder::class,
            RestaurantFoundationSeeder::class,
        ]);

        // Local and test installs get a usable sample menu out of the box.
        // Never invent menu items or prices in production databases.
        if (app()->environment(['local', 'testing'])) {
            $this->call(RestaurantCatalogSeeder::class);
        }

        foreach (['صبحانه', 'عصرانه'] as $index => $name) {
            Category::query()->firstOrCreate(
                ['name' => $name],
                ['sort_order' => $index + 1, 'is_active' => true],
            );
        }
    }
}
