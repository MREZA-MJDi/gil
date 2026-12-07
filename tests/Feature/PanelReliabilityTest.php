<?php

namespace Tests\\Feature;

use App\\Models\\Category;
use App\\Models\\Ingredient;
use App\\Models\\IngredientInventoryMovement;
use App\\Models\\Product;
use App\\Models\\RestaurantTable;
use App\\Models\\User;
use Illuminate\\Foundation\\Testing\\RefreshDatabase;
use Illuminate\\Support\\Str;
use Tests\\TestCase;

class PanelReliabilityTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::query()->create([
            'name' => 'Panel Reliability Admin',
            'email' => 'panel-reliability@example.test',
            'password' => 'test-only-password-12345',
            'is_admin' => true,
        ]);
        $category = Category::query()->create([
            'name' => 'دسته تست اعلان',
            'sort_order' => 1,
            'is_active' => true,
        ]);
        $this->product = Product::query()->create([
            'category_id' => $category->id,
            'name' => 'محصول اعلان تست',
            'base_price' => 125000,
            'status' => 'active',
            'sort_order' => 1,
            'stock_quantity' => 10,
            'low_stock_threshold' => 1,
        ]);
    }

    public function test_ingredient_metadata_and_stock_are_saved_in_one_idempotent_operation(): void
    {
        $this->actingAs($this->admin);
        $ingredient = Ingredient::query()->create([
            'name' => 'قهوه تست یکپارچه',
            'unit' => 'g',
            'stock_quantity' => '10.000',
            'low_stock_threshold' => '2.000',
            'cost_per_unit' => 20,
            'is_active' => true,
        ]);
        $payload = [
            'name' => 'قهوه اصلاح‌شده',
            'unit' => 'g',
            'low_stock_threshold' => 3,
            'stock_quantity' => 8.5,
            'cost_per_unit' => 25,
            'is_active' => true,
            'idempotency_key' => 'ingredient-edit-idempotency-001',
        ];

        $this->patchJson('/admin/api/ingredients/'.$ingredient->id, $payload)
            ->assertOk()
            ->assertJsonPath('data.name', 'قهوه اصلاح‌شده')
            ->assertJsonPath('data.stock_quantity', '8.500');

        $this->assertSame('8.500', $ingredient->fresh()->stock_quantity);
        $this->assertDatabaseHas('ingredient_inventory_movements', [
            'ingredient_id' => $ingredient->id,
            'movement_type' => 'outbound',
            'quantity_delta' => '-1.500',
            'stock_before' => '10.000',
            'stock_after' => '8.500',
            'idempotency_key' => $payload['idempotency_key'],
        ]);

        $this->postJson('/admin/api/ingredients/'.$ingredient->id.'/movements', [
            'direction' => 'in',
            'quantity' => 1.5,
            'reason' => 'ورودی بعد از اصلاح',
            'idempotency_key' => 'ingredient-followup-stock-in-001',
        ])->assertCreated();
        $this->assertSame('10.000', $ingredient->fresh()->stock_quantity);

        $this->patchJson('/admin/api/ingredients/'.$ingredient->id, $payload)->assertOk();
        $this->assertSame('10.000', $ingredient->fresh()->stock_quantity);
        $this->assertSame(2, IngredientInventoryMovement::query()->where('ingredient_id', $ingredient->id)->count());
    }

    public function test_floor_layout_is_saved_through_one_batch_endpoint(): void
    {
        $this->actingAs($this->admin);
        $first = RestaurantTable::query()->create([
            'name' => 'میز یک',
            'token' => Str::random(64),
            'is_active' => true,
        ]);
        $second = RestaurantTable::query()->create([
            'name' => 'میز دو',
            'token' => Str::random(64),
            'is_active' => true,
        ]);

        $this->putJson('/admin/api/tables/layout', [
            'tables' => [
                ['id' => $first->id, 'pos_x' => 15, 'pos_y' => 25, 'seats' => 2, 'shape' => 'round'],
                ['id' => $second->id, 'pos_x' => 70, 'pos_y' => 65, 'seats' => 6, 'shape' => 'long'],
            ],
        ])->assertOk()
            ->assertJsonPath('data.saved', 2)
            ->assertJsonCount(2, 'data.tables');

        $this->assertDatabaseHas('restaurant_tables', [
            'id' => $first->id, 'pos_x' => 15, 'pos_y' => 25, 'seats' => 2, 'shape' => 'round',
        ]);
        $this->assertDatabaseHas('restaurant_tables', [
            'id' => $second->id, 'pos_x' => 70, 'pos_y' => 65, 'seats' => 6, 'shape' => 'long',
        ]);
    }

    public function test_panel_notifications_return_real_new_orders_and_low_stock_ingredients(): void
    {
        $this->actingAs($this->admin);
        $ingredient = Ingredient::query()->create([
            'name' => 'شیر کم‌موجودی',
            'unit' => 'L',
            'stock_quantity' => '1.000',
            'low_stock_threshold' => '2.000',
            'cost_per_unit' => 30000,
            'is_active' => true,
        ]);

        $created = $this->postJson('/admin/api/orders', [
            'channel' => 'counter',
            'items' => [['product_id' => $this->product->id, 'quantity' => 1, 'options' => []]],
            'discount' => 0,
        ], ['Idempotency-Key' => 'panel-notification-order-0001'])->assertCreated();
        $orderId = (int) $created->json('data.id');

        $this->getJson('/admin/api/notifications?after_order_id=0')
            ->assertOk()
            ->assertJsonPath('data.orders.0.id', $orderId)
            ->assertJsonPath('data.low_stock.0.id', $ingredient->id)
            ->assertJsonPath('data.low_stock.0.name', 'شیر کم‌موجودی');

        $this->getJson('/admin/api/notifications?after_order_id='.$orderId)
            ->assertOk()
            ->assertJsonCount(0, 'data.orders');
    }
}
