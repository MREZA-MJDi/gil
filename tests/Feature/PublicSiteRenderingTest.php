<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductOption;
use App\Models\RestaurantSetting;
use App\Models\RestaurantTable;
use App\Models\SiteMediaAsset;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class PublicSiteRenderingTest extends TestCase
{
    use RefreshDatabase;

    private function activeCategory(string $name = 'غذاهای خانه'): Category
    {
        return Category::query()->create([
            'name' => $name,
            'sort_order' => 1,
            'is_active' => true,
        ]);
    }

    private function product(Category $category, string $name, array $attributes = []): Product
    {
        return Product::query()->create(array_merge([
            'category_id' => $category->id,
            'name' => $name,
            'description' => 'توضیح '.$name,
            'base_price' => 145000,
            'status' => 'active',
            'sort_order' => 1,
        ], $attributes));
    }

    public function test_homepage_only_shows_approved_positive_customer_feedback(): void
    {
        \App\Models\CustomerFeedback::query()->create([
            'customer_name' => 'مریم رضایی',
            'kind' => 'praise',
            'rating' => 5,
            'message' => 'صبحانه تازه و برخورد عالی بود.',
            'status' => 'resolved',
        ]);
        \App\Models\CustomerFeedback::query()->create([
            'customer_name' => 'مهمان ناراضی',
            'kind' => 'complaint',
            'rating' => 1,
            'message' => 'این پیام نباید عمومی شود.',
            'status' => 'resolved',
        ]);

        $this->get(route('home'))->assertOk()
            ->assertSee('صبحانه تازه و برخورد عالی بود.')
            ->assertDontSee('این پیام نباید عمومی شود.');
    }

    public function test_homepage_uses_the_pushed_demo_shell_and_live_database_catalog(): void
    {
        $category = $this->activeCategory();
        foreach (range(1, 10) as $number) {
            $this->product($category, 'محصول واقعی '.$number, ['sort_order' => $number]);
        }

        $this->get(route('home'))
            ->assertOk()
            ->assertSee('data-initial-page="home"', false)
            ->assertSee('data-page="home"', false)
            ->assertSee('صبحونه‌ی دلبر،')
            ->assertSee('عصرونه‌ی گیلاسی')
            ->assertSee('window.GIL_SITE_DATA', false)
            ->assertSee('محصول واقعی 10')
            ->assertSee(route('public.orders.store'))
            ->assertDontSee('data-kg-header', false);
    }

    public function test_menu_route_uses_the_same_demo_and_only_active_in_stock_products(): void
    {
        $category = $this->activeCategory('نوشیدنی‌ها');
        $this->product($category, 'لاته زعفرانی');
        $this->product($category, 'نوشیدنی ناموجود', ['stock_quantity' => 0]);
        $inactive = Category::query()->create(['name' => 'دسته خاموش', 'sort_order' => 2, 'is_active' => false]);
        $this->product($inactive, 'محصول دسته خاموش');

        $this->get(route('public.menu'))
            ->assertOk()
            ->assertSee('data-initial-page="menu"', false)
            ->assertSee('data-page="menu"', false)
            ->assertSee('لاته زعفرانی')
            ->assertDontSee('نوشیدنی ناموجود')
            ->assertDontSee('محصول دسته خاموش');
    }

    public function test_storefront_serializes_product_photos_options_and_dashboard_media_slots(): void
    {
        $category = $this->activeCategory();
        $product = $this->product($category, 'پنکیک تصویر دار', [
            'image_path' => 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=85',
        ]);
        ProductOption::query()->create([
            'product_id' => $product->id,
            'name' => 'عسل اضافه',
            'type' => 'addon',
            'price' => 12000,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        foreach ([
            'brand_logo' => 'site-media/logo.png',
            'home_hero' => 'site-media/home-hero.webp',
            'home_special' => 'site-media/home-special.webp',
            'home_colleague' => 'site-media/home-colleague.webp',
            'home_bento_qr' => 'site-media/bento-qr.webp',
            'home_bento_reservation' => 'site-media/bento-reserve.webp',
            'home_bento_homemade' => 'site-media/bento-home.webp',
            'home_bento_colleague' => 'site-media/bento-colleague.webp',
            'specials_loyalty' => 'site-media/loyalty.webp',
            'specials_weekly' => 'site-media/weekly.webp',
            'about_story' => 'site-media/story.webp',
            'about_gallery_1' => 'site-media/gallery-1.webp',
            'about_gallery_2' => 'site-media/gallery-2.webp',
            'about_gallery_3' => 'site-media/gallery-3.webp',
            'about_gallery_4' => 'site-media/gallery-4.webp',
            'table_special' => 'site-media/table-special.webp',
        ] as $slot => $path) {
            SiteMediaAsset::query()->create(['slot' => $slot, 'path' => $path, 'alt_text' => 'تصویر '.$slot]);
        }

        $response = $this->get(route('home'))->assertOk()
            ->assertSee('پنکیک تصویر دار')
            ->assertSee('عسل اضافه')
            ->assertSee('/storage/site-media/logo.png')
            ->assertSee('تصویر brand_logo');

        foreach (['home_hero', 'home_special', 'home_colleague', 'home_bento_qr', 'home_bento_reservation', 'home_bento_homemade', 'home_bento_colleague', 'specials_loyalty', 'specials_weekly', 'about_story', 'about_gallery_1', 'about_gallery_2', 'about_gallery_3', 'about_gallery_4', 'table_special'] as $slot) {
            $response->assertSee($slot);
        }

        $this->assertStringContainsString('function applyMedia()', file_get_contents(resource_path('js/app.js')));
    }

    public function test_reservation_route_uses_the_same_demo_shell_and_real_endpoint_contract(): void
    {
        $this->get(route('public.reservations.create'))
            ->assertOk()
            ->assertSee('data-initial-page="reserve"', false)
            ->assertSee('data-page="reserve"', false)
            ->assertSee('window.GIL_ENDPOINTS', false)
            ->assertSee(route('public.reservations.store'))
            ->assertSee('رزرو میز');
    }

    public function test_qr_scan_renders_demo_shell_and_uses_real_table_catalog_endpoint(): void
    {
        RestaurantSetting::current()->forceFill(['customer_menu_enabled' => true])->save();
        $category = $this->activeCategory();
        $this->product($category, 'املت QR');
        $table = RestaurantTable::query()->create([
            'name' => 'میز QR تست',
            'token' => Str::random(48),
            'is_active' => true,
        ]);

        $this->get(route('customer.menu.show', ['token' => $table->token]))
            ->assertOk()
            ->assertSee('data-initial-page="table"', false)
            ->assertSee('window.GIL_QR_TABLE', false)
            ->assertSee('میز QR تست')
            ->assertSee(route('customer.menu.data', ['token' => $table->token]));

        $this->getJson(route('customer.menu.data', ['token' => $table->token]))
            ->assertOk()
            ->assertJsonPath('data.table.name', 'میز QR تست')
            ->assertJsonPath('data.categories.0.products.0.name', 'املت QR')
            ->assertJsonMissingPath('data.categories.0.products.0.stock_quantity');
    }
}
