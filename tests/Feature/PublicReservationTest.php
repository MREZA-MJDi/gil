<?php

namespace Tests\Feature;

use App\Models\Reservation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class PublicReservationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_draft_survives_login_and_requires_explicit_submission(): void
    {
        $customer = User::factory()->create(['phone' => '+989121234567', 'password' => 'customer-password-12345', 'is_admin' => false]);
        $startsAt = Carbon::now(config('app.timezone'))->addDays(3)->setTime(18, 30)->format('Y-m-d\TH:i');
        $draft = ['party_size' => 3, 'starts_at' => $startsAt, 'duration_minutes' => 90,
            'purpose' => 'table', 'notes' => 'کنار پنجره', 'idempotency_key' => 'reservation-draft-test-0001'];

        $this->post(route('public.reservations.draft'), $draft)->assertRedirect(route('customer.login'));
        $this->assertDatabaseCount('reservations', 0);
        $this->post(route('customer.login.store'), ['phone' => $customer->phone, 'password' => 'customer-password-12345'])
            ->assertRedirect(route('public.reservations.create'));
        $this->get(route('public.reservations.create'))->assertOk()->assertSee('کنار پنجره')->assertSee($startsAt);
        $this->assertDatabaseCount('reservations', 0);
        $this->postJson(route('public.reservations.store'), $draft)->assertCreated();
        $this->assertDatabaseCount('reservations', 1);
    }

    public function test_guest_draft_survives_registration(): void
    {
        $startsAt = Carbon::now(config('app.timezone'))->addDays(3)->setTime(18, 30)->format('Y-m-d\TH:i');
        $this->post(route('public.reservations.draft'), [
            'party_size' => 4, 'starts_at' => $startsAt, 'duration_minutes' => 90,
            'purpose' => 'birthday', 'notes' => 'تولد', 'idempotency_key' => 'reservation-register-0001',
        ])->assertRedirect(route('customer.login'));
        $this->post(route('customer.register.store'), [
            'name' => 'مشتری', 'phone' => '09121234567', 'password' => 'customer-password-12345',
            'password_confirmation' => 'customer-password-12345',
        ])->assertRedirect(route('public.reservations.create'));
        $this->get(route('public.reservations.create'))->assertOk()->assertSee('تولد')->assertSee($startsAt);
        $this->assertDatabaseCount('reservations', 0);
    }

    public function test_customer_can_submit_a_future_reservation_from_the_public_page(): void
    {
        $customer = User::factory()->create(['name' => 'مشتری آزمایشی', 'phone' => '+989121234567', 'email' => null, 'is_admin' => false]);
        $startsAt = Carbon::now(config('app.timezone'))->addDays(3)->setTime(18, 30)->format('Y-m-d\TH:i');

        $response = $this->actingAs($customer)->withHeaders([
            'Accept' => 'application/json',
            'Idempotency-Key' => 'public-reserve-test-0001',
        ])->postJson(route('public.reservations.store'), [
            'party_size' => 3,
            'starts_at' => $startsAt,
            'duration_minutes' => 90,
            'notes' => 'درخواست پنجره',
            'idempotency_key' => 'public-reserve-test-0001',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.party_size', 3);

        $this->assertDatabaseHas('reservations', [
            'source' => 'website',
            'customer_id' => $customer->id,
            'phone' => '+989121234567',
            'customer_name' => 'مشتری آزمایشی',
        ]);
    }

    public function test_retried_public_reservation_does_not_create_a_duplicate(): void
    {
        $customer = User::factory()->create(['name' => 'مشتری تکراری شبکه', 'phone' => '+989121234568', 'email' => null, 'is_admin' => false]);
        $payload = [
            'party_size' => 2,
            'starts_at' => Carbon::now(config('app.timezone'))->addDays(4)->setTime(19, 0)->format('Y-m-d\TH:i'),
            'duration_minutes' => 90,
            'notes' => null,
            'idempotency_key' => 'public-reserve-test-0002',
        ];

        $this->actingAs($customer)->withHeaders(['Accept' => 'application/json', 'Idempotency-Key' => $payload['idempotency_key']])
            ->postJson(route('public.reservations.store'), $payload)->assertCreated();

        $this->actingAs($customer)->withHeaders(['Accept' => 'application/json', 'Idempotency-Key' => $payload['idempotency_key']])
            ->postJson(route('public.reservations.store'), $payload)->assertOk();

        $this->assertSame(1, Reservation::query()->where('idempotency_key', $payload['idempotency_key'])->count());
    }
}
