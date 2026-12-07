<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemnooshPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_panel_persists_layout_and_creates_real_menu_links(): void
    {
        $this->withoutVite();
        $this->get('/admin')->assertRedirect();
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $this->get('/admin')->assertOk()
            ->assertViewIs('gil.index')
            ->assertSee('data-gil-root')
            ->assertSee('id="gil-data"', false)
            ->assertViewHas('gilData', function (array $data): bool {
                return isset($data['settings'], $data['metrics'], $data['qrImages'])
                    && array_key_exists('cashShift', $data)
                    && isset($data['productIds'], $data['ingredientIds'], $data['tableIds'], $data['reservationIds']);
            });
        $id = $this->postJson('/admin/api/tables', [
            'name' => 'تراس', 'seats' => 6, 'shape' => 'round', 'pos_x' => 10, 'pos_y' => 20,
        ])->assertCreated()->json('data.id');
        $this->patchJson("/admin/api/tables/$id", ['pos_x' => 0])->assertOk();
        $this->patchJson("/admin/api/tables/$id", ['pos_y' => 110])->assertUnprocessable();
        $this->getJson('/admin/api/tables')->assertOk()->assertJsonPath('data.0.seats', 6)
            ->assertJsonPath('data.0.shape', 'round')->assertJsonPath('data.0.pos_x', 0);
        $this->getJson('/admin/api/dashboard')->assertOk()->assertJsonCount(24, 'data.activity.hours');
    }
}
