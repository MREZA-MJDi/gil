<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\Product;
use App\Models\RestaurantTable;
use App\Models\User;
use Database\Seeders\RestaurantCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RestaurantCatalogSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeded_catalog_can_be_edited_and_deleted_through_admin_api(): void
    {
        $this->actingAs(User::query()->create([
            'name' => 'Manager', 'email' => 'manager@example.test',
            'password' => 'test-password-12345', 'is_admin' => true,
        ]));
        $this->seed(RestaurantCatalogSeeder::class);
        $product = Product::where('name', 'اسپرسو')->firstOrFail();
        $table = RestaurantTable::where('name', 'میز ۱')->firstOrFail();
        $ingredient = Ingredient::where('name', 'قهوه')->firstOrFail();

        $this->patchJson("/admin/api/products/{$product->id}", ['name' => 'اسپرسو دوبل'])->assertOk();
        $this->patchJson("/admin/api/tables/{$table->id}", ['name' => 'میز حیاط'])->assertOk();
        $this->patchJson("/admin/api/ingredients/{$ingredient->id}", [
            'name' => 'قهوه عربیکا', 'unit' => 'g', 'cost_per_unit' => 20, 'is_active' => true,
        ])->assertOk();
        $this->seed(RestaurantCatalogSeeder::class);
        $this->assertSame('اسپرسو دوبل', $product->refresh()->name);
        $this->assertSame('میز حیاط', $table->refresh()->name);
        $this->assertSame('قهوه عربیکا', $ingredient->refresh()->name);
        $this->assertDatabaseCount('products', 8);
        $this->deleteJson("/admin/api/products/{$product->id}")->assertOk();
        $this->deleteJson("/admin/api/tables/{$table->id}")->assertOk();
        $this->deleteJson("/admin/api/ingredients/{$ingredient->id}")->assertOk();
        $this->assertModelMissing($product);
        $this->assertModelMissing($table);
        $this->assertModelMissing($ingredient);
    }
    public function test_catalog_seeder_creates_sellable_products_and_pos_keeps_unavailable_items_visible(): void
    {
        $this->seed(RestaurantCatalogSeeder::class);

        $espresso = Product::query()->where('name', 'اسپرسو')->firstOrFail();
        $this->assertSame('active', $espresso->status->value);
        $this->assertGreaterThan(0, $espresso->base_price);

        $espresso->forceFill(['stock_quantity' => 0])->save();
        $payload = app(\\App\\Services\\GilPanelDataService::class)->payload();
        $index = collect($payload['productIds'])->search($espresso->id);

        $this->assertNotFalse($index);
        $this->assertSame('اسپرسو', $payload['M'][$index][0]);
        $this->assertSame(false, $payload['M'][$index][4]);
        $this->assertSame(0, $payload['M'][$index][5]);
        $this->assertFalse($payload['AV'][$index]);
    }

}
