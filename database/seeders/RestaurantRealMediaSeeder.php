<?php

namespace Database\Seeders;

use App\Models\SiteMediaAsset;
use Illuminate\Database\Seeder;

class RestaurantRealMediaSeeder extends Seeder
{
    public function run(): void
    {
        // Remove only bundled media assignments. Operator uploads are untouched.
        SiteMediaAsset::query()
            ->where('path', 'like', 'site-media/real/photo_2026-12-06_%')
            ->delete();
    }
}
