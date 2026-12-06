<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use App\Models\IngredientInventoryMovement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryConsumptionReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_monthly_usage_nets_cancelled_orders_and_excludes_other_months(): void
    {
        $item = Ingredient::create(['name' => 'چای', 'unit' => 'گرم', 'cost_per_unit' => 5]);
        foreach ([['inbound', 80], ['order', -30], ['order_cancelled', 5], ['outbound', -4], ['inbound', 100]] as $i => [$type, $delta]) {
            IngredientInventoryMovement::create([
                'ingredient_id' => $item->id, 'movement_type' => $type, 'quantity_delta' => $delta,
                'stock_before' => 100, 'stock_after' => 100 + $delta, 'reason' => 'گزارش آزمون',
                'created_at' => $i === 4 ? '2025-04-21' : '2025-04-04',
            ]);
        }
        $this->actingAs(User::factory()->create(['is_admin' => true]))
            ->getJson('/admin/api/inventory-consumption?from=2025-03-21&to=2025-04-20')
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.purchased', 80)->assertJsonPath('data.0.consumed', 25)
            ->assertJsonPath('data.0.wasted', 4)->assertJsonPath('data.0.consumed_cost', 125);
    }
}
