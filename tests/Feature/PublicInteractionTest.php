<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\CustomerFeedback;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicInteractionTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_review_qr_table_service_requests(): void
    {
        $table = \App\Models\RestaurantTable::query()->create([
            'name' => 'میز مدیریت',
            'token' => \Illuminate\Support\Str::random(48),
            'is_active' => true,
        ]);
        $request = \App\Models\RestaurantTableRequest::query()->create([
            'restaurant_table_id' => $table->id,
            'type' => 'waiter',
            'status' => 'new',
            'idempotency_key' => 'table-admin-review-0001',
        ]);
        $admin = \App\Models\User::factory()->create(['is_admin' => true]);

        $this->actingAs($admin)->getJson(route('admin.api.table-requests.index'))
            ->assertOk()->assertJsonPath('data.0.id', $request->id);
        $this->actingAs($admin)->patchJson(route('admin.api.table-requests.update', ['tableRequest' => $request->id]), [
            'status' => 'completed',
        ])->assertOk()->assertJsonPath('data.status', 'completed');

        $this->assertDatabaseHas('restaurant_table_requests', ['id' => $request->id, 'status' => 'completed', 'handled_by' => $admin->id]);
    }

    public function test_qr_table_service_requests_are_persisted_and_idempotent(): void
    {
        \App\Models\RestaurantSetting::current()->forceFill(['customer_menu_enabled' => true])->save();
        $table = \App\Models\RestaurantTable::query()->create([
            'name' => 'میز سرویس',
            'token' => \Illuminate\Support\Str::random(48),
            'is_active' => true,
        ]);
        $payload = ['type' => 'waiter', 'idempotency_key' => 'table-waiter-request-0001'];
        $first = $this->postJson(route('customer.menu.requests.store', ['token' => $table->token]), $payload)
            ->assertCreated()->assertJsonPath('data.status', 'new');
        $this->postJson(route('customer.menu.requests.store', ['token' => $table->token]), $payload)
            ->assertOk()->assertJsonPath('data.id', $first->json('data.id'));
        $this->assertDatabaseCount('restaurant_table_requests', 1);
    }

    public function test_public_contact_form_persists_a_message_for_the_admin_inbox(): void
    {
        $this->postJson(route('public.contact.store'), [
            'name' => 'مریم',
            'contact' => '۰۹۱۲۱۲۳۴۵۶۷',
            'message' => 'لطفاً برای مراسم آخر هفته با من تماس بگیرید.',
        ])->assertCreated()->assertJsonPath('data.status', 'new');

        $this->assertDatabaseHas('customer_feedback', [
            'customer_id' => null,
            'customer_name' => 'مریم',
            'phone' => '+989121234567',
            'kind' => 'suggestion',
            'rating' => null,
            'status' => 'new',
            'message' => 'لطفاً برای مراسم آخر هفته با من تماس بگیرید.',
        ]);
    }

    public function test_colleague_lunch_order_gets_server_calculated_fifteen_percent_discount(): void
    {
        $category = Category::query()->create(['name' => 'ناهار همکاران', 'sort_order' => 1, 'is_active' => true]);
        $product = Product::query()->create([
            'category_id' => $category->id,
            'name' => 'خوراک روز همکار',
            'base_price' => 100000,
            'status' => 'active',
            'sort_order' => 1,
        ]);

        $response = $this->postJson(route('public.orders.store'), [
            'order_context' => 'colleague',
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
            'customer_name' => 'سارا',
            'customer_phone' => '09121234567',
            'customer_note' => 'واحد ۱۸ · تحویل ۱۳:۰۰',
            'payment_preference' => 'at_counter',
            'idempotency_key' => 'colleague-lunch-order-0001',
        ])->assertCreated();

        $orderNumber = $response->json('data.number');
        $this->assertDatabaseHas('orders', [
            'number' => $orderNumber,
            'source' => 'colleague',
            'discount' => 30000,
            'subtotal' => 200000,
            'total' => 170000,
            'customer_note' => 'واحد ۱۸ · تحویل ۱۳:۰۰',
        ]);
    }

    public function test_colleague_discount_cannot_be_applied_to_products_outside_the_lunch_category(): void
    {
        $category = Category::query()->create(['name' => 'صبحانه', 'sort_order' => 1, 'is_active' => true]);
        $product = Product::query()->create([
            'category_id' => $category->id,
            'name' => 'املت',
            'base_price' => 100000,
            'status' => 'active',
        ]);

        $this->postJson(route('public.orders.store'), [
            'order_context' => 'colleague',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'customer_name' => 'سارا',
            'customer_phone' => '09121234567',
            'idempotency_key' => 'colleague-lunch-invalid-0001',
        ])->assertStatus(422);

        $this->assertDatabaseCount('orders', 0);
    }
}
