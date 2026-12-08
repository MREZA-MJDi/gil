<?php
namespace Database\Seeders;
use App\Models\RestaurantSetting;
use App\Models\SiteMediaAsset;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
class RestaurantRealMediaSeeder extends Seeder
{
    public function run(): void
    {
        $slots = [
            'hero' => ['14-43-01', 'صبحانه خانه گیلاسی'],
            'story_main' => ['14-42-23', 'دکور خانه گیلاسی'],
            'gallery_1' => ['14-42-05', 'غذای خانه گیلاسی'],
            'gallery_2' => ['14-42-09', 'چای و فضای رستوران'],
            'gallery_3' => ['14-43-59', 'میز خانه گیلاسی'],
            'gallery_4' => ['14-44-02', 'نمای بیرونی'],
        ];
        $disk = Storage::disk('public');
        foreach (glob(__DIR__.'/media/*.jpg') as $file) {
            $path = 'site-media/real/'.basename($file);
            if (!$disk->exists($path) && !$disk->put($path, file_get_contents($file))) {
                throw new RuntimeException('Cannot write '.$path);
            }
        }
        // Remove only the two original seeded card images, never operator uploads.
        foreach ([
            'home_reservation_banner' => '14-42-18',
            'home_tile_story' => '14-44-00',
        ] as $slot => $time) {
            SiteMediaAsset::where('slot', $slot)
                ->where('path', 'site-media/real/photo_2026-12-06_'.$time.'.jpg')
                ->delete();
        }
        foreach ($slots as $slot => [$time, $alt]) {
            $path = 'site-media/real/photo_2026-12-06_'.$time.'.jpg';
            if (!$disk->exists($path)) throw new RuntimeException('Missing '.$path);
            SiteMediaAsset::firstOrCreate(['slot' => $slot], ['path' => $path, 'alt_text' => $alt]);
        }
        RestaurantSetting::current()->update([
            'name' => 'خانه گیلاسی',
            'address' => 'قزوین، مینودر، جنب استخر الهیه، ساختمان آرساس',
            'phone' => '09120832179',
        ]);
    }
}
