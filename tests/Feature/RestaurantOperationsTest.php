<?php

namespace Tests\Feature;

use App\Models\CashMovement;
use App\Models\Category;
use App\Models\Ingredient;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductOption;
use App\Models\RestaurantSetting;
use App\Models\SiteMediaAsset;
use App\Models\RestaurantTable;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RestaurantOperationsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Category $category;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::query()->create([
            'name' => 'Operations Test Admin',
            'email' => 'ops-test@example.test',
            'password' => 'test-only-password-12345',
            'is_admin' => true,
        ]);
        $this->category = Category::query()->create([
            'name' => 'دسته تست',
            'sort_order' => 1,
            'is_active' => true,
        ]);
        $this->product = Product::query()->create([
            'category_id' => $this->category->id,
            'name' => 'محصول تست',
            'base_price' => 125000,
            'status' => 'active',
            'sort_order' => 1,
            'stock_quantity' => 5,
            'low_stock_threshold' => 5,
        ]);
    }

    public function test_currency_is_fixed_to_toman_and_rial_cannot_be_saved(): void
    {
        $settings = RestaurantSetting::current();
        $settings->forceFill(['currency_label' => 'ریال'])->save();

        $this->actingAs($this->admin)
            ->getJson('/admin/api/settings')
            ->assertOk()
            ->assertJsonPath('data.currency_label', 'تومان');

        $this->actingAs($this->admin)
            ->patchJson('/admin/api/settings', ['currency_label' => 'ریال'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['currency_label']);

        $this->assertDatabaseHas('restaurant_settings', [
            'id' => $settings->id,
            'currency_label' => 'ریال',
        ]);
    }

    public function test_admin_api_requires_authentication(): void
    {
        $this->getJson('/admin/api/dashboard')->assertUnauthorized();
    }

    public function test_admin_dashboard_redirects_guests_to_admin_login_route(): void
    {
        $this->get('/admin')->assertRedirect(route('admin.login'));
    }

    public function test_public_home_and_menu_render_database_catalog(): void
    {
        $this->product->forceFill([
            'name' => 'لاته تست',
            'description' => 'قهوه تازه با شیر',
            'base_price' => 95000,
        ])->save();

        $this->get('/')
            ->assertOk()
            ->assertSee('data-initial-page="home"', false)
            ->assertSee('data-page="home"', false)
            ->assertSee('صبحونه‌ی دلبر،')
            ->assertSee('لاته تست')
            ->assertDontSee('data-kg-header', false)
            ->assertDontSee('ورود کارکنان');

        $this->actingAs($this->admin)->get('/')
            ->assertOk()
            ->assertSee('class="profile-link"', false)
            ->assertSee(route('admin.dashboard'))
            ->assertDontSee('پنل مدیریت')
            ->assertDontSee('خروج');

        $this->get('/menu')->assertOk()
            ->assertSee('data-initial-page="menu"', false)
            ->assertSee('لاته تست');
    }

    public function test_public_home_and_reservation_use_dashboard_managed_media_assets(): void
    {
        SiteMediaAsset::query()->create([
            'slot' => 'hero',
            'path' => 'site-media/hero/dashboard-hero.webp',
            'alt_text' => 'تصویر اصلی بارگذاری‌شده از داشبورد',
            'uploaded_by' => $this->admin->id,
        ]);
        SiteMediaAsset::query()->create([
            'slot' => 'gallery_1',
            'path' => 'site-media/gallery_1/reservation.webp',
            'alt_text' => 'تصویر رزرو بارگذاری‌شده از داشبورد',
            'uploaded_by' => $this->admin->id,
        ]);

        $this->get('/')
            ->assertOk()
            ->assertSee('/storage/site-media/hero/dashboard-hero.webp', false);

        $customer = User::query()->create(['name' => 'مشتری رزرو تست', 'phone' => '+989121234567', 'email' => null, 'password' => 'customer-test-password-12345', 'is_admin' => false]);
        $this->actingAs($customer)->get('/reserve')
            ->assertOk()
            ->assertSee('/storage/site-media/gallery_1/reservation.webp', false)
            ->assertSee('رزرو میز');
    }

    public function test_dashboard_settings_has_a_live_brand_logo_uploader_with_public_sized_preview(): void
    {
        $this->withoutVite();
        $this->actingAs($this->admin)->get('/admin?page=settings')->assertOk()
            ->assertSee('id="gil-data"', false)
            ->assertSee('brand_logo_url');
        $settingsPage = file_get_contents(resource_path('js/gil/pages/settings.js'));
        $this->assertIsString($settingsPage);
        $this->assertStringContainsString('لوگوی اصلی سایت', $settingsPage);
        $this->assertStringContainsString('brand-preview', $settingsPage);
        $styles = file_get_contents(resource_path('css/gil/settings.css'));
        $compactStyles = preg_replace('/\\s+/', '', $styles);
        $this->assertStringContainsString('width:60px;height:60px;', $compactStyles);
        $this->assertStringContainsString('width:52px;height:52px;', $compactStyles);
        $this->assertStringContainsString('object-fit:contain', $compactStyles);
    }

    public function test_admin_can_save_business_hours_and_public_homepage_uses_them(): void
    {
        $admin = \App\Models\User::factory()->create(['is_admin' => true]);
        $hours = array_fill(0, 7, ['open' => '09:30', 'close' => '21:15', 'closed' => false]);
        $hours[6]['closed'] = true;

        $this->actingAs($admin)->patchJson(route('admin.api.settings.update'), [
            'homepage_content' => ['business_hours' => $hours],
        ])->assertOk();

        $this->get(route('home'))->assertOk()
            ->assertSee('"hours":[[9.5,21.25]', false)
            ->assertSee('"closed":true', false);
    }

    public function test_admin_can_upload_and_delete_a_demo_storefront_media_slot(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');
        $admin = \App\Models\User::factory()->create(['is_admin' => true]);

        $upload = $this->actingAs($admin)->postJson(route('admin.api.media.store'), [
            'slot' => 'home_bento_qr',
            'image' => \Illuminate\Http\UploadedFile::fake()->image('qr-card.webp'),
            'alt_text' => 'تصویر کارت QR',
        ])->assertCreated()->assertJsonPath('data.slot', 'home_bento_qr');

        $assetId = $upload->json('data.id');
        $this->get('/')->assertOk()->assertSee('تصویر کارت QR')->assertSee('site-media/home_bento_qr');

        $this->deleteJson(route('admin.api.media.destroy', ['media' => $assetId]))
            ->assertOk();
        $this->assertDatabaseMissing('site_media_assets', ['id' => $assetId]);
        $this->get('/')->assertOk()->assertDontSee('site-media/home_bento_qr');
    }

    public function test_admin_can_upload_brand_logo_and_public_homepage_uses_the_saved_asset(): void
    {
        Storage::fake('public');

        $this->actingAs($this->admin)
            ->post('/admin/api/media', [
                'slot' => 'brand_logo',
                'image' => UploadedFile::fake()->image('brand-logo.png', 320, 320),
                'alt_text' => 'لوگوی اصلی خانه گیلاسی',
            ])
            ->assertCreated()
            ->assertJsonPath('data.slot', 'brand_logo')
            ->assertJsonPath('data.alt_text', 'لوگوی اصلی خانه گیلاسی');

        $asset = SiteMediaAsset::query()->where('slot', 'brand_logo')->firstOrFail();
        Storage::disk('public')->assertExists($asset->path);

        $this->get('/')
            ->assertOk()
            ->assertSee($asset->url, false)
            ->assertSee('لوگوی اصلی خانه گیلاسی');
    }

    public function test_local_admin_seeder_uses_mobile_and_strong_password_credentials(): void
    {
        config([
            'app.env' => 'local',
            'admin.name' => 'Local Test Admin',
            'admin.phone' => '09121230001',
            'admin.email' => null,
            'admin.password' => 'local-test-password-123456',
        ]);

        Artisan::call('db:seed', ['--class' => \Database\Seeders\AdminUserSeeder::class]);

        $this->post('/admin/login', [
            'phone' => '09121230001',
            'password' => 'local-test-password-123456',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs(User::query()->where('phone', '+989121230001')->first());
    }

    public function test_admin_login_works_with_seeded_mobile_configuration(): void
    {
        config([
            'admin.name' => 'Seeded Test Admin',
            'admin.phone' => '+989121230002',
            'admin.email' => null,
            'admin.password' => 'seeded-test-password-123456',
        ]);

        Artisan::call('db:seed', ['--class' => \Database\Seeders\AdminUserSeeder::class]);

        $this->post('/admin/login', [
            'phone' => '09121230002',
            'password' => 'seeded-test-password-123456',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticated();
        $this->assertTrue(auth()->user()->is_admin);
    }

    public function test_online_order_acceptance_is_persisted_and_controls_public_checkout(): void
    {
        $settings = RestaurantSetting::current();
        $this->assertTrue($settings->online_orders_enabled);

        $this->actingAs($this->admin)
            ->patchJson('/admin/api/settings', ['online_orders_enabled' => false])
            ->assertOk()
            ->assertJsonPath('data.online_orders_enabled', false);

        $this->postJson(route('public.orders.store'), [])
            ->assertStatus(409);

        $this->patchJson('/admin/api/settings', ['online_orders_enabled' => true])
            ->assertOk()
            ->assertJsonPath('data.online_orders_enabled', true);
    }

    public function test_dashboard_endpoint_returns_operational_metrics_from_database(): void
    {
        $this->actingAs($this->admin)
            ->getJson('/admin/api/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'registered_sales',
                    'collections_net',
                    'orders_count',
                    'orders_by_status',
                    'open_invoice_amount',
                    'low_stock_count',
                    'low_stock_products' => [['id', 'name', 'stock_quantity', 'low_stock_threshold']],
                    'popular_products',
                    'pending_orders_count',
                    'pending_reservations_count',
                    'pending_feedback_count',
                    'recent_reservations',
                    'today_reservations_count',
                    'active_cash_shift',
                    'recent_orders',
                ],
            ])
            ->assertJsonPath('data.orders_count', 0)
            ->assertJsonPath('data.low_stock_count', 1)
            ->assertJsonPath('data.low_stock_products.0.id', $this->product->id)
            ->assertJsonPath('data.pending_orders_count', 0)
            ->assertJsonPath('data.pending_reservations_count', 0)
            ->assertJsonPath('data.pending_feedback_count', 0);
    }

    public function test_dashboard_overview_renders_reservation_order_and_product_attention_panels(): void
    {
        $this->withoutVite();
        $this->actingAs($this->admin)->get('/admin')->assertOk()
            ->assertSee('data-gil-root', false);
        $response = $this->getJson('/admin/api/dashboard')->assertOk();
        $response->assertJsonStructure(['data' => [
            'pending_reservations_count', 'low_stock_count', 'recent_orders',
            'low_stock_ingredients', 'activity' => ['hours', 'comparison'],
        ]]);
    }

    public function test_panel_checkout_rolls_back_then_replays_split_payment_once(): void
    {
        $this->actingAs($this->admin);
        $payload = [...$this->orderPayload(1), 'tender' => 'split', 'idempotency_key' => 'panel-split-retry-001'];
        $this->postJson('/admin/api/checkout', $payload)->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
        $this->assertEquals(5, $this->product->refresh()->stock_quantity);
        $this->postJson('/admin/api/cash-shift/open', ['cashier_name' => 'A', 'opening_cash' => 0])->assertSuccessful();
        $id = $this->postJson('/admin/api/checkout', $payload)->assertCreated()->json('data.id');
        $this->postJson('/admin/api/checkout', $payload)->assertCreated()->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('payments', 2);
        $this->assertEquals(4, $this->product->refresh()->stock_quantity);
    }

    public function test_dashboard_exposes_recent_reservation_requests_low_stock_and_seven_day_top_sellers(): void
    {
        $this->actingAs($this->admin);

        $order = $this->postJson('/admin/api/orders', $this->orderPayload(2), [
            'Idempotency-Key' => 'dashboard-signals-order-0001',
        ])->assertCreated();
        $orderId = $order->json('data.id');

        $startsAt = now()->addDays(3)->setTime(18, 30);
        $reservation = $this->postJson('/admin/api/reservations', [
            'customer_name' => 'مهمان داشبورد',
            'phone' => '09121234567',
            'party_size' => 4,
            'starts_at' => $startsAt->format('Y-m-d H:i:s'),
            'duration_minutes' => 90,
            'notes' => 'درخواست نمونه داشبورد',
        ], ['Idempotency-Key' => 'dashboard-signals-reservation-01'])->assertCreated();
        $reservationReference = $reservation->json('data.reference');

        $this->getJson('/admin/api/dashboard')
            ->assertOk()
            ->assertJsonPath('data.pending_orders_count', 1)
            ->assertJsonPath('data.pending_reservations_count', 1)
            ->assertJsonPath('data.recent_reservations.0.reference', $reservationReference)
            ->assertJsonPath('data.low_stock_products.0.id', $this->product->id)
            ->assertJsonPath('data.popular_products.0.product_id', $this->product->id)
            ->assertJsonPath('data.popular_products.0.units_sold', 2);

        $this->assertDatabaseHas('orders', ['id' => $orderId, 'status' => 'new']);
    }

    public function test_admin_order_list_is_sorted_by_latest_created_order_first(): void
    {
        $this->actingAs($this->admin);

        $first = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'order-latest-sort-first-0001',
        ])->assertCreated();
        $second = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'order-latest-sort-second-01',
        ])->assertCreated();

        $firstId = $first->json('data.id');
        $secondId = $second->json('data.id');
        Order::query()->whereKey($firstId)->update(['created_at' => now()->subHours(2)]);
        Order::query()->whereKey($secondId)->update(['created_at' => now()->subMinute()]);

        $this->getJson('/admin/api/orders?sort=latest&per_page=10')
            ->assertOk()
            ->assertJsonPath('data.0.id', $secondId)
            ->assertJsonPath('data.1.id', $firstId);
    }

    public function test_dashboard_aggregates_sales_collections_and_open_invoices_from_database(): void
    {
        $this->actingAs($this->admin);

        $created = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'dashboard-order-aggregate-0001',
        ])->assertCreated();

        $orderId = $created->json('data.id');
        $total = (int) $created->json('data.total');

        $payment = $this->postJson('/admin/api/orders/'.$orderId.'/payments', [
            'amount' => 50000,
            'method' => 'card_terminal',
        ], ['Idempotency-Key' => 'dashboard-payment-aggregate-01'])->assertCreated();

        $this->postJson('/admin/api/payments/'.$payment->json('data.id').'/refunds', [
            'amount' => 20000,
            'reason' => 'بازپرداخت بخشی برای تست شاخص‌ها',
        ], ['Idempotency-Key' => 'dashboard-refund-aggregate-01'])->assertCreated();

        $this->getJson('/admin/api/dashboard')
            ->assertOk()
            ->assertJsonPath('data.orders_count', 1)
            ->assertJsonPath('data.registered_sales', $total)
            ->assertJsonPath('data.collections_gross', 50000)
            ->assertJsonPath('data.refunds', 20000)
            ->assertJsonPath('data.collections_net', 30000)
            ->assertJsonPath('data.open_invoice_amount', $total - 30000);
    }

    public function test_product_with_recipe_cannot_be_deleted_and_returns_conflict(): void
    {
        $this->actingAs($this->admin);
        $ingredient = Ingredient::query()->create([
            'name' => 'ماده اولیه وابسته به رسپی',
            'unit' => 'g',
            'stock_quantity' => '100.000',
            'cost_per_unit' => 10,
            'is_active' => true,
        ]);
        $this->product->recipeIngredients()->attach($ingredient->id, ['quantity' => '10.000']);

        $this->deleteJson('/admin/api/products/'.$this->product->id)
            ->assertStatus(409);

        $this->assertDatabaseHas('products', ['id' => $this->product->id]);
        $this->assertDatabaseHas('product_recipe_ingredients', [
            'product_id' => $this->product->id,
            'ingredient_id' => $ingredient->id,
        ]);
    }

    public function test_pos_catalog_excludes_inactive_products_and_inactive_categories(): void
    {
        $inactiveCategory = Category::query()->create([
            'name' => 'دسته غیرفعال',
            'sort_order' => 2,
            'is_active' => false,
        ]);
        $inactiveCategoryProduct = Product::query()->create([
            'category_id' => $inactiveCategory->id,
            'name' => 'محصول دسته غیرفعال',
            'base_price' => 90000,
            'status' => 'active',
            'sort_order' => 1,
        ]);
        $inactiveProduct = Product::query()->create([
            'category_id' => $this->category->id,
            'name' => 'محصول غیرفعال',
            'base_price' => 80000,
            'status' => 'inactive',
            'sort_order' => 2,
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson('/admin/api/products?available=1&per_page=100')
            ->assertOk();

        $returnedIds = collect($response->json('data'))->pluck('id')->all();
        $this->assertContains($this->product->id, $returnedIds);
        $this->assertNotContains($inactiveCategoryProduct->id, $returnedIds);
        $this->assertNotContains($inactiveProduct->id, $returnedIds);
    }

    public function test_order_creation_is_idempotent_and_consumes_stock_once(): void
    {
        $this->actingAs($this->admin);
        $payload = $this->orderPayload(2);
        $headers = ['Idempotency-Key' => 'order-test-key-0001'];

        $first = $this->postJson('/admin/api/orders', $payload, $headers)->assertCreated();
        $second = $this->postJson('/admin/api/orders', $payload, $headers)->assertCreated();

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertSame(3, $this->product->fresh()->stock_quantity);
        $this->assertSame(1, InventoryMovement::query()->where('movement_type', 'order')->count());
        $this->assertSame(1, Order::query()->count());
    }

    public function test_order_and_cashier_lists_put_the_newest_order_first(): void
    {
        $this->actingAs($this->admin);

        $createdIds = [];
        foreach (['pos-list-order-0001', 'pos-list-order-0002', 'pos-list-order-0003'] as $key) {
            $response = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
                'Idempotency-Key' => $key,
            ])->assertCreated();

            $createdIds[] = $response->json('data.id');
        }

        $expectedNewestFirst = array_reverse($createdIds);

        $this->getJson('/admin/api/orders?sort=latest&per_page=25')
            ->assertOk()
            ->assertJsonPath('data.0.id', $expectedNewestFirst[0])
            ->assertJsonPath('data.1.id', $expectedNewestFirst[1])
            ->assertJsonPath('data.2.id', $expectedNewestFirst[2]);

        $this->getJson('/admin/api/orders?sort=latest&unsettled=1&active=1&per_page=25')
            ->assertOk()
            ->assertJsonPath('data.0.id', $expectedNewestFirst[0])
            ->assertJsonPath('data.1.id', $expectedNewestFirst[1])
            ->assertJsonPath('data.2.id', $expectedNewestFirst[2]);
    }

    public function test_order_rejects_more_than_one_size_option_for_a_product_line(): void
    {
        $this->actingAs($this->admin);
        $firstSize = ProductOption::query()->create([
            'product_id' => $this->product->id,
            'name' => 'سایز کوچک',
            'type' => 'size',
            'price' => 0,
            'is_active' => true,
            'sort_order' => 1,
        ]);
        $secondSize = ProductOption::query()->create([
            'product_id' => $this->product->id,
            'name' => 'سایز بزرگ',
            'type' => 'size',
            'price' => 25000,
            'is_active' => true,
            'sort_order' => 2,
        ]);

        $this->postJson('/admin/api/orders', [
            ...$this->orderPayload(1),
            'items' => [[
                'product_id' => $this->product->id,
                'quantity' => 1,
                'options' => [['id' => $firstSize->id], ['id' => $secondSize->id]],
            ]],
        ], ['Idempotency-Key' => 'order-multiple-size-test-01'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('items');

        $this->assertDatabaseCount('orders', 0);
        $this->assertSame(5, $this->product->fresh()->stock_quantity);
    }

    public function test_order_cancellation_restores_tracked_stock_and_records_a_movement(): void
    {
        $this->actingAs($this->admin);

        $created = $this->postJson('/admin/api/orders', $this->orderPayload(2), [
            'Idempotency-Key' => 'order-cancel-test-0001',
        ])->assertCreated();
        $orderId = $created->json('data.id');
        $this->assertSame(3, $this->product->fresh()->stock_quantity);

        $this->postJson('/admin/api/orders/'.$orderId.'/cancel', ['reason' => 'مشتری سفارش را لغو کرد'])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(5, $this->product->fresh()->stock_quantity);
        $this->assertSame(1, InventoryMovement::query()->where('movement_type', 'order_cancelled')->count());
    }

    public function test_order_rejects_quantity_greater_than_tracked_stock(): void
    {
        $this->actingAs($this->admin)
            ->postJson('/admin/api/orders', $this->orderPayload(6), [
                'Idempotency-Key' => 'order-no-stock-test-0001',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['items']);

        $this->assertSame(5, $this->product->fresh()->stock_quantity);
        $this->assertSame(0, Order::query()->count());
    }

    public function test_payment_and_partial_refund_are_reflected_in_order_and_cash_ledger(): void
    {
        $this->actingAs($this->admin);

        $this->postJson('/admin/api/cash-shift/open', ['opening_cash' => 500000])->assertCreated();
        $created = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'order-payment-test-0001',
        ])->assertCreated();
        $orderId = $created->json('data.id');
        $total = (int) $created->json('data.total');

        $payment = $this->postJson('/admin/api/orders/'.$orderId.'/payments', [
            'amount' => $total,
            'method' => 'cash',
        ], ['Idempotency-Key' => 'payment-test-key-0001'])->assertCreated();
        $paymentId = $payment->json('data.id');

        $this->assertDatabaseHas('orders', ['id' => $orderId, 'payment_status' => 'paid']);
        $this->assertSame(1, CashMovement::query()->where('direction', 'in')->count());

        $this->postJson('/admin/api/payments/'.$paymentId.'/refunds', [
            'amount' => 25000,
            'reason' => 'اصلاح سفارش طبق درخواست مشتری',
        ], ['Idempotency-Key' => 'refund-test-key-0001'])->assertCreated();

        $this->assertDatabaseHas('orders', ['id' => $orderId, 'payment_status' => 'partially_refunded']);
        $this->assertSame(1, CashMovement::query()->where('direction', 'out')->count());
        $this->assertDatabaseHas('cash_shifts', ['status' => 'open', 'open_lock' => 1]);
    }

    public function test_inventory_adjustment_is_idempotent_and_cannot_make_stock_negative(): void
    {
        $this->actingAs($this->admin);
        $payload = [
            'product_id' => $this->product->id,
            'direction' => 'in',
            'quantity' => 3,
            'reason' => 'رسید خرید تست',
        ];
        $headers = ['Idempotency-Key' => 'inventory-test-key-0001'];

        $first = $this->postJson('/admin/api/inventory/adjustments', $payload, $headers)->assertCreated();
        $second = $this->postJson('/admin/api/inventory/adjustments', $payload, $headers)->assertCreated();

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertSame(8, $this->product->fresh()->stock_quantity);
        $this->assertSame(1, InventoryMovement::query()->where('movement_type', 'manual')->count());

        $this->postJson('/admin/api/inventory/adjustments', [
            'product_id' => $this->product->id,
            'direction' => 'out',
            'quantity' => 100,
            'reason' => 'اصلاح تست بیش از موجودی',
        ], ['Idempotency-Key' => 'inventory-test-key-0002'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);

        $this->assertSame(8, $this->product->fresh()->stock_quantity);
    }

    public function test_cash_payment_requires_open_shift(): void
    {
        $this->actingAs($this->admin);
        $created = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'order-no-shift-test-0001',
        ])->assertCreated();

        $this->postJson('/admin/api/orders/'.$created->json('data.id').'/payments', [
            'amount' => (int) $created->json('data.total'),
            'method' => 'cash',
        ], ['Idempotency-Key' => 'payment-no-shift-test-0001'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cash_shift']);
    }

    public function test_settings_and_report_endpoints_are_authenticated_and_responsive(): void
    {
        $this->actingAs($this->admin);

        $this->getJson('/admin/api/settings')->assertOk()->assertJsonPath('data.currency_label', 'تومان');
        $homepageContent = [
            'hero_eyebrow' => 'کافه آزمایشی',
            'hero_title_line1' => 'طعم تازه،',
            'hero_title_line2' => 'هر روز.',
            'hero_description' => 'متن هیرو که مدیر ویرایش کرده است.',
            'hero_primary_cta' => 'منوی تست',
            'hero_secondary_cta' => 'رزرو تست',
            'hero_badge_title' => 'با عشق',
            'hero_badge_description' => 'روزانه و تازه',
            'showcase_eyebrow' => 'گزیده',
            'showcase_title' => 'محصولات منتخب',
            'showcase_description' => 'توضیح اسلایدر از تنظیمات ذخیره می‌شود.',
        ];

        $this->patchJson('/admin/api/settings', [
            'tax_basis_points' => 900,
            'homepage_content' => $homepageContent,
        ])->assertOk()
            ->assertJsonPath('data.tax_basis_points', 900)
            ->assertJsonPath('data.homepage_content.hero_title_line1', 'طعم تازه،')
            ->assertJsonPath('data.homepage_content.showcase_title', 'محصولات منتخب');

        $this->getJson('/admin/api/reports/sales')
            ->assertOk()
            ->assertJsonStructure(['data' => ['summary', 'daily', 'payments_by_method', 'top_products']]);
    }

    public function test_qr_menu_displays_active_food_options_images_and_price_rules(): void
    {
        $table = RestaurantTable::query()->create([
            'name' => 'میز منوی تست',
            'token' => str_repeat('d', 64),
            'is_active' => true,
        ]);
        Product::query()->whereKey($this->product->id)->update([
            'description' => 'قهوه تست با توضیحات کامل',
            'ingredients' => 'قهوه، شیر',
            'allergens' => json_encode(['شیر'], JSON_UNESCAPED_UNICODE),
            'dietary_tags' => json_encode(['گیاهی نیست'], JSON_UNESCAPED_UNICODE),
            'calories' => 180,
            'preparation_time_minutes' => 7,
        ]);
        Product::query()->create([
            'category_id' => $this->category->id,
            'name' => 'محصول ناموجود تست',
            'base_price' => 90000,
            'status' => 'active',
            'sort_order' => 2,
            'stock_quantity' => 0,
        ]);
        ProductOption::query()->create([
            'product_id' => $this->product->id,
            'name' => 'سایز بزرگ',
            'type' => 'size',
            'price' => 25000,
            'is_active' => true,
            'sort_order' => 1,
        ]);
        ProductOption::query()->create([
            'product_id' => $this->product->id,
            'name' => 'سیروپ',
            'type' => 'addon',
            'price' => 10000,
            'is_active' => true,
            'sort_order' => 2,
        ]);
        $settings = RestaurantSetting::current();
        $settings->forceFill([
            'name' => 'کافه تست',
            'currency_label' => 'تومان',
            'tax_basis_points' => 900,
            'service_basis_points' => 500,
            'customer_menu_enabled' => true,
        ])->save();

        $this->get('/menu/'.$table->token)->assertOk()->assertSee('میز منوی تست');
        $this->getJson('/menu/'.$table->token.'/data')
            ->assertOk()
            ->assertJsonPath('data.table.name', 'میز منوی تست')
            ->assertJsonPath('data.settings.name', 'کافه تست')
            ->assertJsonPath('data.settings.tax_basis_points', 900)
            ->assertJsonPath('data.settings.service_basis_points', 500)
            ->assertJsonPath('data.categories.0.products.0.name', 'محصول تست')
            ->assertJsonPath('data.categories.0.products.0.base_price', 125000)
            ->assertJsonPath('data.categories.0.products.0.description', 'قهوه تست با توضیحات کامل')
            ->assertJsonPath('data.categories.0.products.0.ingredients', 'قهوه، شیر')
            ->assertJsonPath('data.categories.0.products.0.allergens.0', 'شیر')
            ->assertJsonPath('data.categories.0.products.0.dietary_tags.0', 'گیاهی نیست')
            ->assertJsonPath('data.categories.0.products.0.calories', 180)
            ->assertJsonPath('data.categories.0.products.0.preparation_time_minutes', 7)
            ->assertJsonPath('data.categories.0.products.0.options.0.name', 'سایز بزرگ')
            ->assertJsonPath('data.categories.0.products.0.options.0.price', 25000)
            ->assertJsonPath('data.categories.0.products.0.options.1.name', 'سیروپ')
            ->assertJsonPath('data.categories.0.products.0.options.1.price', 10000)
            ->assertJsonCount(1, 'data.categories.0.products')
            ->assertJsonMissingPath('data.categories.0.products.0.stock_quantity')
            ->assertJsonMissingPath('data.categories.0.products.0.low_stock_threshold')
            ->assertJsonMissingPath('data.categories.0.products.0.image_path')
            ->assertJsonMissingPath('data.categories.0.products.0.options.0.product_id');
    }

    public function test_customer_qr_cannot_submit_an_order_for_another_table(): void
    {
        $table = RestaurantTable::query()->create([
            'name' => 'میز QR تست',
            'token' => str_repeat('a', 64),
            'is_active' => true,
        ]);
        $otherTable = RestaurantTable::query()->create([
            'name' => 'میز دیگر تست',
            'token' => str_repeat('b', 64),
            'is_active' => true,
        ]);
        RestaurantSetting::current();

        $this->postJson('/menu/'.$table->token.'/orders', [
            'restaurant_table_id' => $otherTable->id,
            ...$this->orderPayload(1),
            'channel' => 'dine_in',
        ], ['Idempotency-Key' => 'qr-table-mismatch-0001'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['restaurant_table_id']);

        $this->assertSame(0, Order::query()->count());
        $this->assertSame(5, $this->product->fresh()->stock_quantity);
    }

    public function test_qr_customer_cannot_set_staff_discount_or_internal_note(): void
    {
        $table = RestaurantTable::query()->create(['name' => 'میز تست', 'token' => str_repeat('c', 64), 'is_active' => true]);
        RestaurantSetting::current()->forceFill(['customer_menu_enabled' => true])->save();
        $payload = [...$this->orderPayload(1), 'channel' => 'dine_in', 'discount' => 1000, 'internal_note' => 'یادداشت دستکاری‌شده'];
        $this->postJson('/menu/'.$table->token.'/orders', $payload, ['Idempotency-Key' => 'qr-untrusted-fields-0001'])->assertCreated();
        $this->assertDatabaseHas('orders', ['restaurant_table_id' => $table->id, 'source' => 'qr', 'discount' => 0, 'internal_note' => null]);
    }

    public function test_order_state_transitions_and_print_endpoints_follow_the_saved_order(): void
    {
        $this->actingAs($this->admin);
        $created = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'order-status-test-0001',
        ])->assertCreated();
        $orderId = $created->json('data.id');

        $this->patchJson('/admin/api/orders/'.$orderId.'/status', ['status' => 'delivered'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        foreach (['confirmed', 'preparing', 'ready', 'delivered'] as $status) {
            $this->patchJson('/admin/api/orders/'.$orderId.'/status', ['status' => $status])->assertOk()
                ->assertJsonPath('data.status', $status);
        }

        $this->getJson('/admin/api/orders/'.$orderId.'/invoice')->assertOk()->assertJsonPath('type', 'invoice');
        $this->getJson('/admin/api/orders/'.$orderId.'/kitchen-slip')->assertOk()->assertJsonPath('type', 'kitchen');
        $this->getJson('/admin/api/orders/'.$orderId.'/receipt')
            ->assertOk()
            ->assertJsonPath('type', 'receipt')
            ->assertJsonPath('data.payment_status', 'unpaid');

        $firstPrint = $this->postJson('/admin/api/orders/'.$orderId.'/print-log', ['type' => 'invoice'])
            ->assertCreated()->assertJsonPath('data.is_reprint', false);
        $secondPrint = $this->postJson('/admin/api/orders/'.$orderId.'/print-log', ['type' => 'invoice'])
            ->assertCreated()->assertJsonPath('data.is_reprint', true);
        $this->assertSame($firstPrint->json('data.document_number'), $secondPrint->json('data.document_number'));
    }

    public function test_admin_table_list_respects_server_pagination(): void
    {
        foreach (['میز صفحه اول', 'میز صفحه دوم', 'میز صفحه سوم'] as $index => $name) {
            RestaurantTable::query()->create([
                'name' => $name,
                'token' => str_repeat((string) ($index + 1), 48),
                'is_active' => true,
            ]);
        }

        $response = $this->actingAs($this->admin)
            ->getJson('/admin/api/tables?per_page=10&page=1')
            ->assertOk();

        $response->assertJsonPath('current_page', 1)
            ->assertJsonPath('per_page', 10)
            ->assertJsonPath('total', 3);
    }

    public function test_reservation_creation_is_idempotent_and_prevents_table_overlap(): void
    {
        $this->actingAs($this->admin);
        $table = RestaurantTable::query()->create([
            'name' => 'میز رزرو تست',
            'token' => str_repeat('c', 64),
            'is_active' => true,
        ]);
        $startsAt = now()->addDay()->startOfHour()->format('Y-m-d H:i:s');
        $payload = [
            'restaurant_table_id' => $table->id,
            'customer_name' => 'مشتری تست',
            'phone' => '09120000000',
            'party_size' => 3,
            'starts_at' => $startsAt,
            'duration_minutes' => 90,
            'notes' => 'تست رزرو',
        ];

        $first = $this->postJson('/admin/api/reservations', $payload, [
            'Idempotency-Key' => 'reservation-test-key-01',
        ])->assertCreated();
        $retry = $this->postJson('/admin/api/reservations', $payload, [
            'Idempotency-Key' => 'reservation-test-key-01',
        ])->assertOk();

        $this->assertSame($first->json('data.id'), $retry->json('data.id'));
        $this->assertSame(1, \App\Models\Reservation::query()->count());

        $conflicting = $payload;
        $conflicting['starts_at'] = now()->parse($startsAt)->addMinutes(30)->format('Y-m-d H:i:s');
        $this->postJson('/admin/api/reservations', $conflicting, [
            'Idempotency-Key' => 'reservation-test-key-02',
        ])->assertUnprocessable()->assertJsonValidationErrors(['restaurant_table_id']);

        $this->assertSame(1, \App\Models\Reservation::query()->count());
    }

    public function test_cashier_name_and_shift_closeout_summary_are_persisted_and_returned(): void
    {
        $this->actingAs($this->admin);

        $opened = $this->postJson('/admin/api/cash-shift/open', [
            'cashier_name' => 'مسئول شیفت آزمایشی',
            'opening_cash' => 10000,
            'note' => 'شروع شیفت صبح',
        ])->assertCreated()
            ->assertJsonPath('data.cashier_name', 'مسئول شیفت آزمایشی');

        $shiftId = $opened->json('data.id');

        $this->getJson('/admin/api/cash-shift')
            ->assertOk()
            ->assertJsonPath('data.status', 'open')
            ->assertJsonPath('data.cashier_name', 'مسئول شیفت آزمایشی')
            ->assertJsonPath('data.opener.name', $this->admin->name);

        $order = $this->postJson('/admin/api/orders', $this->orderPayload(1), [
            'Idempotency-Key' => 'cashier-closeout-order-0001',
        ])->assertCreated();

        $orderId = $order->json('data.id');
        $total = (int) $order->json('data.total');
        $this->assertGreaterThanOrEqual(65000, $total);

        $this->postJson('/admin/api/orders/'.$orderId.'/payments', [
            'amount' => 50000,
            'method' => 'cash',
        ], ['Idempotency-Key' => 'cashier-closeout-cash-payment-01'])->assertCreated();

        $cardPayment = $this->postJson('/admin/api/orders/'.$orderId.'/payments', [
            'amount' => 15000,
            'method' => 'card_terminal',
        ], ['Idempotency-Key' => 'cashier-closeout-card-payment-01'])->assertCreated();

        $this->postJson('/admin/api/payments/'.$cardPayment->json('data.id').'/refunds', [
            'amount' => 5000,
            'reason' => 'بازپرداخت آزمایشی کارت‌خوان',
        ], ['Idempotency-Key' => 'cashier-closeout-refund-01'])->assertCreated();

        $this->postJson('/admin/api/cash-shift/'.$shiftId.'/close', [
            'counted_cash' => 60000,
            'note' => 'تحویل کامل صندوق',
        ])->assertOk()
            ->assertJsonPath('data.status', 'closed')
            ->assertJsonPath('data.cashier_name', 'مسئول شیفت آزمایشی')
            ->assertJsonPath('data.orders_count', 1)
            ->assertJsonPath('data.cancelled_orders_count', 0)
            ->assertJsonPath('data.gross_sales', $total)
            ->assertJsonPath('data.payments_total', 65000)
            ->assertJsonPath('data.cash_payments_total', 50000)
            ->assertJsonPath('data.card_payments_total', 15000)
            ->assertJsonPath('data.cash_in_total', 50000)
            ->assertJsonPath('data.cash_out_total', 0)
            ->assertJsonPath('data.cash_movements_count', 1)
            ->assertJsonPath('data.refunds_total', 5000)
            ->assertJsonPath('data.net_collections_total', 60000)
            ->assertJsonPath('data.expected_cash', 60000)
            ->assertJsonPath('data.counted_cash', 60000)
            ->assertJsonPath('data.difference', 0);

        $this->assertDatabaseHas('cash_shifts', [
            'id' => $shiftId,
            'cashier_name' => 'مسئول شیفت آزمایشی',
            'orders_count' => 1,
            'gross_sales' => $total,
            'cash_payments_total' => 50000,
            'card_payments_total' => 15000,
            'cash_in_total' => 50000,
            'cash_out_total' => 0,
            'cash_movements_count' => 1,
            'refunds_total' => 5000,
            'net_collections_total' => 60000,
            'counted_cash' => 60000,
            'difference' => 0,
        ]);

        $this->getJson('/admin/api/cash-shift')
            ->assertOk()
            ->assertJsonPath('data.id', $shiftId)
            ->assertJsonPath('data.status', 'closed')
            ->assertJsonPath('data.cashier_name', 'مسئول شیفت آزمایشی')
            ->assertJsonPath('data.net_collections_total', 60000);
    }

    public function test_cash_shift_close_reconciles_opening_balance_and_movements(): void
    {
        $this->actingAs($this->admin);
        $shift = $this->postJson('/admin/api/cash-shift/open', ['opening_cash' => 1000])->assertCreated();
        $shiftId = $shift->json('data.id');

        $this->postJson('/admin/api/cash-shift/'.$shiftId.'/movements', [
            'direction' => 'in', 'amount' => 500, 'reason' => 'شارژ صندوق',
        ], ['Idempotency-Key' => 'cash-movement-test-0001'])->assertCreated();
        $this->postJson('/admin/api/cash-shift/'.$shiftId.'/movements', [
            'direction' => 'out', 'amount' => 100, 'reason' => 'تنخواه تست',
        ], ['Idempotency-Key' => 'cash-movement-test-0002'])->assertCreated();

        $this->getJson('/admin/api/cash-shift')
            ->assertOk()
            ->assertJsonPath('data.cash_in_total', 500)
            ->assertJsonPath('data.cash_out_total', 100)
            ->assertJsonPath('data.expected_cash', 1400)
            ->assertJsonCount(2, 'data.movements');

        $this->postJson('/admin/api/cash-shift/'.$shiftId.'/close', [
            'counted_cash' => 1400, 'note' => 'تست تطبیق صندوق',
        ])->assertOk()
          ->assertJsonPath('data.expected_cash', 1400)
          ->assertJsonPath('data.counted_cash', 1400)
          ->assertJsonPath('data.difference', 0)
          ->assertJsonPath('data.status', 'closed');
    }

    public function test_recipe_ingredients_are_consumed_atomically_and_restored_when_an_order_is_cancelled(): void
    {
        $this->actingAs($this->admin);
        $ingredient = \App\Models\Ingredient::query()->create([
            'name' => 'دانه قهوه تست',
            'unit' => 'g',
            'stock_quantity' => '100.000',
            'low_stock_threshold' => '10.000',
            'cost_per_unit' => 25,
            'is_active' => true,
        ]);

        $this->putJson('/admin/api/products/'.$this->product->id.'/recipe', [
            'ingredients' => [['ingredient_id' => $ingredient->id, 'quantity' => 18]],
        ])->assertOk()
          ->assertJsonPath('data.recipe_ingredients.0.id', $ingredient->id);

        $created = $this->postJson('/admin/api/orders', $this->orderPayload(2), [
            'Idempotency-Key' => 'recipe-consumption-order-0001',
        ])->assertCreated();

        $this->assertSame('64.000', $ingredient->fresh()->stock_quantity);
        $orderId = $created->json('data.id');
        $this->assertSame(18.0, (float) Order::query()->findOrFail($orderId)->items()->first()->recipe_snapshot[0]['quantity']);

        $this->postJson('/admin/api/orders/'.$orderId.'/cancel', ['reason' => 'لغو سفارش تست'])
            ->assertOk();

        $this->assertSame('100.000', $ingredient->fresh()->stock_quantity);
        $this->assertSame(5, $this->product->fresh()->stock_quantity);
        $this->assertDatabaseHas('ingredient_inventory_movements', [
            'ingredient_id' => $ingredient->id,
            'order_id' => $orderId,
            'movement_type' => 'order_cancelled',
            'stock_after' => '100.000',
        ]);
    }

    public function test_public_takeaway_order_is_unpaid_and_saved_in_the_main_order_system(): void
    {
        $this->postJson('/online-orders', [
            'items' => [['product_id' => $this->product->id, 'quantity' => 1]],
            'customer_name' => 'مشتری سایت',
            'customer_phone' => '09120000000',
            'customer_note' => 'برای تحویل حضوری',
            'idempotency_key' => 'public-website-order-0001',
        ])->assertCreated()
          ->assertJsonPath('data.status', 'new')
          ->assertJsonPath('data.payment_status', 'unpaid');

        $order = Order::query()->where('customer_phone', '09120000000')->firstOrFail();
        $this->assertSame('website', $order->source);
        $this->assertSame('takeaway', $order->channel);
        $this->assertSame(125000, $order->subtotal);
        $this->assertSame(4, $this->product->fresh()->stock_quantity);
    }

    public function test_public_birthday_request_is_recorded_as_pending_for_staff_confirmation(): void
    {
        $reservationCustomer = User::query()->create([
            'name' => 'مشتری جشن',
            'email' => 'birthday-customer@example.test',
            'phone' => '+989121111111',
            'password' => 'birthday-customer-test-password',
            'is_admin' => false,
        ]);

        $this->actingAs($reservationCustomer)->post('/reserve', [
            'customer_name' => 'مشتری جشن',
            'phone' => '09121111111',
            'email' => 'birthday@example.test',
            'purpose' => 'birthday',
            'occasion_name' => 'تولد تست',
            'party_size' => 8,
            'starts_at' => now()->addDays(4)->format('Y-m-d\TH:i'),
            'duration_minutes' => 120,
            'estimated_budget' => 5000000,
            'notes' => 'کیک و تزیین ساده',
            'idempotency_key' => 'public-birthday-request-0001',
            'website' => '',
        ])->assertRedirect(route('public.reservations.received'));

        $reservation = \App\Models\Reservation::query()->where('phone', '+989121111111')->firstOrFail();
        $this->assertSame('website', $reservation->source);
        $this->assertSame('birthday', $reservation->purpose);
        $this->assertSame('pending', $reservation->status->value);
        $this->assertSame('تولد تست', $reservation->occasion_name);
        $this->assertNull($reservation->created_by);
    }

    public function test_signed_marketplace_webhook_creates_one_order_for_replayed_external_order(): void
    {
        config(['integrations.order_webhook_secret' => str_repeat('X', 40)]);
        $body = json_encode([
            'external_order_id' => 'marketplace-order-42',
            'customer_name' => 'مشتری بیرونی',
            'customer_phone' => '09123333333',
            'items' => [['product_id' => $this->product->id, 'quantity' => 1]],
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $signature = 'sha256='.hash_hmac('sha256', $body, str_repeat('X', 40));
        $server = [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_GIL_SIGNATURE' => $signature,
        ];

        $this->call('POST', '/api/integrations/orders/snappfood', [], [], [], $server, $body)
            ->assertCreated()
            ->assertJsonPath('data.payment_status', 'unpaid');

        $this->call('POST', '/api/integrations/orders/snappfood', [], [], [], $server, $body)
            ->assertOk();

        $this->assertSame(1, Order::query()->count());
        $order = Order::query()->firstOrFail();
        $this->assertSame('snappfood', $order->source);
        $this->assertSame('snappfood', $order->external_provider);
        $this->assertSame('marketplace-order-42', $order->external_order_id);
        $this->assertSame('unpaid', $order->payment_status->value);
    }

    private function orderPayload(int $quantity): array
    {
        return [
            'channel' => 'counter',
            'items' => [[
                'product_id' => $this->product->id,
                'quantity' => $quantity,
                'options' => [],
            ]],
            'discount' => 0,
        ];
    }

    public function test_public_reservation_requires_a_table_before_confirmation(): void
    {
        $startsAt = \Illuminate\Support\Carbon::now(config('app.timezone'))->addDays(5)->setTime(17, 0);
        $reservation = \App\Models\Reservation::query()->create([
            'reference' => 'RSV-PUBLIC-001',
            'customer_name' => 'مشتری رزرو',
            'phone' => '+989121234567',
            'party_size' => 2,
            'starts_at' => $startsAt,
            'duration_minutes' => 90,
            'ends_at' => $startsAt->copy()->addMinutes(90),
            'status' => 'pending',
            'source' => 'public',
            'idempotency_key' => 'public-transition-test-01',
            'idempotency_hash' => hash('sha256', 'reservation-1'),
        ]);

        $this->actingAs($this->admin)
            ->patchJson('/admin/api/reservations/'.$reservation->id.'/status', ['status' => 'confirmed'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('restaurant_table_id');

        $this->assertSame('pending', $reservation->fresh()->status->value);
    }

    public function test_public_reservation_can_be_confirmed_after_assigning_an_active_table(): void
    {
        $table = RestaurantTable::query()->create([
            'name' => 'میز رزرو تست',
            'token' => \Illuminate\Support\Str::random(48),
            'is_active' => true,
        ]);
        $startsAt = \Illuminate\Support\Carbon::now(config('app.timezone'))->addDays(6)->setTime(18, 0);
        $reservation = \App\Models\Reservation::query()->create([
            'reference' => 'RSV-PUBLIC-002',
            'customer_name' => 'مشتری رزرو دوم',
            'phone' => '+989121234568',
            'party_size' => 3,
            'starts_at' => $startsAt,
            'duration_minutes' => 90,
            'ends_at' => $startsAt->copy()->addMinutes(90),
            'status' => 'pending',
            'source' => 'public',
            'idempotency_key' => 'public-transition-test-02',
            'idempotency_hash' => hash('sha256', 'reservation-2'),
        ]);

        $this->actingAs($this->admin)
            ->patchJson('/admin/api/reservations/'.$reservation->id.'/status', [
                'status' => 'confirmed',
                'restaurant_table_id' => $table->id,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.table.id', $table->id);

        $this->assertSame($table->id, $reservation->fresh()->restaurant_table_id);
    }

    public function test_reservation_confirmation_rejects_overlapping_table_windows(): void
    {
        $table = RestaurantTable::query()->create([
            'name' => 'میز هم‌پوشانی تست',
            'token' => \Illuminate\Support\Str::random(48),
            'is_active' => true,
        ]);
        $startsAt = \Illuminate\Support\Carbon::now(config('app.timezone'))->addDays(7)->setTime(18, 0);
        \App\Models\Reservation::query()->create([
            'reference' => 'RSV-PUBLIC-003',
            'restaurant_table_id' => $table->id,
            'customer_name' => 'رزرو موجود',
            'phone' => '+989121234569',
            'party_size' => 2,
            'starts_at' => $startsAt,
            'duration_minutes' => 90,
            'ends_at' => $startsAt->copy()->addMinutes(90),
            'status' => 'confirmed',
            'source' => 'public',
            'idempotency_key' => 'public-transition-test-03',
            'idempotency_hash' => hash('sha256', 'reservation-3'),
        ]);
        $pending = \App\Models\Reservation::query()->create([
            'reference' => 'RSV-PUBLIC-004',
            'customer_name' => 'رزرو تداخل',
            'phone' => '+989121234570',
            'party_size' => 2,
            'starts_at' => $startsAt->copy()->addMinutes(30),
            'duration_minutes' => 90,
            'ends_at' => $startsAt->copy()->addMinutes(120),
            'status' => 'pending',
            'source' => 'public',
            'idempotency_key' => 'public-transition-test-04',
            'idempotency_hash' => hash('sha256', 'reservation-4'),
        ]);

        $this->actingAs($this->admin)
            ->patchJson('/admin/api/reservations/'.$pending->id.'/status', [
                'status' => 'confirmed',
                'restaurant_table_id' => $table->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('restaurant_table_id');

        $this->assertSame('pending', $pending->fresh()->status->value);
    }


    public function test_foundation_seeder_does_not_create_demo_catalogue_or_fake_transactions(): void
    {
        config([
            'restaurant.name' => 'کافه واقعی تست',
            'restaurant.phone' => '02112345678',
            'restaurant.address' => 'نشانی ثبت‌شده',
            'restaurant.currency_label' => 'تومان',
            'restaurant.initial_table_names' => [],
        ]);
        $categoriesBefore = Category::query()->count();
        $productsBefore = Product::query()->count();

        Artisan::call('db:seed', ['--class' => \Database\Seeders\RestaurantFoundationSeeder::class]);

        $this->assertDatabaseHas('restaurant_settings', [
            'singleton_key' => 'main',
            'name' => 'کافه واقعی تست',
            'phone' => '02112345678',
        ]);
        $this->assertSame($categoriesBefore, Category::query()->count());
        $this->assertSame($productsBefore, Product::query()->count());
        $this->assertDatabaseCount('restaurant_tables', 0);
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('refunds', 0);
        $this->assertDatabaseCount('reservations', 0);
        $this->assertDatabaseCount('expenses', 0);
    }

    public function test_foundation_seeder_creates_only_explicit_table_names_and_is_idempotent(): void
    {
        config([
            'restaurant.name' => 'کافه میزهای تست',
            'restaurant.initial_table_names' => ['میز سالن', 'میز تراس', 'میز سالن'],
        ]);

        Artisan::call('db:seed', ['--class' => \Database\Seeders\RestaurantFoundationSeeder::class]);
        Artisan::call('db:seed', ['--class' => \Database\Seeders\RestaurantFoundationSeeder::class]);

        $this->assertDatabaseCount('restaurant_tables', 2);
        $this->assertDatabaseHas('restaurant_tables', ['name' => 'میز سالن', 'is_active' => true]);
        $this->assertDatabaseHas('restaurant_tables', ['name' => 'میز تراس', 'is_active' => true]);
        $this->assertDatabaseCount('products', 1);
        $this->assertDatabaseCount('categories', 1);
    }

    public function test_admin_can_edit_and_delete_catalog_records_when_they_have_no_history(): void
    {
        $this->actingAs($this->admin);

        $this->patchJson('/admin/api/categories/'.$this->category->id, [
            'name' => 'دسته ویرایش‌شده',
            'sort_order' => 4,
            'is_active' => true,
        ])->assertOk()->assertJsonPath('data.name', 'دسته ویرایش‌شده');

        $this->deleteJson('/admin/api/products/'.$this->product->id)->assertOk();
        $this->deleteJson('/admin/api/categories/'.$this->category->id)->assertOk();

        $this->assertDatabaseMissing('products', ['id' => $this->product->id]);
        $this->assertDatabaseMissing('categories', ['id' => $this->category->id]);
    }

    public function test_environment_seeded_table_edits_survive_repeated_seed_runs(): void
    {
        config(['restaurant.initial_table_names' => ['میز اولیه']]);

        Artisan::call('db:seed', ['--class' => \Database\Seeders\RestaurantFoundationSeeder::class]);

        $table = RestaurantTable::query()->where('name', 'میز اولیه')->firstOrFail();
        $table->forceFill([
            'name' => 'میز ویرایش‌شده',
            'description' => 'بخش تراس',
            'is_active' => false,
        ])->save();

        Artisan::call('db:seed', ['--class' => \Database\Seeders\RestaurantFoundationSeeder::class]);

        $this->assertSame(1, RestaurantTable::query()->count());
        $this->assertDatabaseHas('restaurant_tables', [
            'id' => $table->id,
            'name' => 'میز ویرایش‌شده',
            'description' => 'بخش تراس',
            'is_active' => 0,
            'seed_key' => 'env-table:'.hash('sha256', 'میز اولیه'),
        ]);
        $this->assertDatabaseMissing('restaurant_tables', ['name' => 'میز اولیه']);
    }

}
