<?php

namespace App\Services;

use App\Models\Order;
use App\Models\RestaurantTable;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RestaurantTableService
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function paginate(int $perPage): \Illuminate\Contracts\Pagination\LengthAwarePaginator
    {
        $tables = RestaurantTable::query()
            ->withCount(['orders as open_orders_count' => fn ($q) => $q->whereNotIn('status', ['delivered', 'cancelled'])])
            ->with(['orders' => fn ($q) => $q->whereNotIn('status', ['delivered', 'cancelled'])->select(['id', 'restaurant_table_id', 'number', 'total', 'payment_status', 'status'])])
            ->orderBy('name')->paginate($perPage);

        $tables->getCollection()->transform(function (RestaurantTable $table) {
            return [
                'id' => $table->id,
                'seats' => $table->seats, 'shape' => $table->shape,
                'pos_x' => $table->pos_x, 'pos_y' => $table->pos_y,
                'name' => $table->name,
                'description' => $table->description,
                'is_active' => $table->is_active,
                'open_orders_count' => $table->open_orders_count,
                'orders' => $table->orders,
                'menu_url' => $table->menuUrl(),
            ];
        });

        return $tables;
    }

    public function create(array $data, ?int $userId = null): RestaurantTable
    {
        return DB::transaction(function () use ($data, $userId) {
            $table = RestaurantTable::query()->create([
                ...$data,
                'description' => $data['description'] ?? null,
                'token' => Str::random(64),
                'is_active' => true,
            ]);
            $this->audit->record('table.created', $table, [], [
                'name' => $table->name, 'is_active' => true,
            ], null, $userId);
            return $table;
        }, attempts: 3);
    }

    public function update(int $tableId, array $data, ?int $userId = null): RestaurantTable
    {
        return DB::transaction(function () use ($tableId, $data, $userId) {
            $table = RestaurantTable::query()->whereKey($tableId)->lockForUpdate()->firstOrFail();
            if (array_key_exists('is_active', $data) && $data['is_active'] === false) {
                $hasOpenOrders = Order::query()
                    ->where('restaurant_table_id', $table->id)
                    ->whereNotIn('status', ['delivered', 'cancelled'])
                    ->exists();

                if ($hasOpenOrders) {
                    throw ValidationException::withMessages([
                        'is_active' => 'میزی که سفارش باز دارد قابل غیرفعال‌سازی نیست.',
                    ]);
                }
            }

            $old = $table->only(array_keys($data));
            $table->fill($data)->save();
            $this->audit->record('table.updated', $table, $old, $table->only(array_keys($data)), null, $userId);
            return $table;
        }, attempts: 3);
    }

    /**
     * Persist a complete floor layout under one transaction and a stable lock order.
     *
     * @param array<int, array{id:int,pos_x:int,pos_y:int,seats:int,shape:string}> $layout
     */
    public function saveLayout(array $layout, int $userId): array
    {
        return DB::transaction(function () use ($layout, $userId) {
            $ids = collect($layout)->pluck('id')->map(fn ($id) => (int) $id)->unique()->sort()->values();
            $tables = RestaurantTable::query()->whereIn('id', $ids)
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            if ($tables->count() !== $ids->count()) {
                throw ValidationException::withMessages(['tables' => 'یک یا چند میز دیگر وجود ندارد؛ صفحه را تازه‌سازی کن.']);
            }

            $saved = [];
            foreach ($layout as $row) {
                $table = $tables->get((int) $row['id']);
                $before = $table->only(['pos_x', 'pos_y', 'seats', 'shape']);
                $table->fill([
                    'pos_x' => (int) $row['pos_x'],
                    'pos_y' => (int) $row['pos_y'],
                    'seats' => (int) $row['seats'],
                    'shape' => $row['shape'],
                ])->save();
                $this->audit->record('table.layout_updated', $table, $before,
                    $table->only(['pos_x', 'pos_y', 'seats', 'shape']), 'floor layout', $userId);
                $saved[] = $table;
            }

            return $saved;
        }, attempts: 3);
    }

    public function delete(int $id, int $userId): void
    {
        DB::transaction(function () use ($id, $userId) {
            $table = RestaurantTable::query()->lockForUpdate()->findOrFail($id);
            abort_if($table->orders()->exists() || DB::table('reservations')->where('restaurant_table_id', $id)->exists(),
                409, 'این میز سابقه سفارش یا رزرو دارد؛ آن را بایگانی کنید.');
            $this->audit->record('table.deleted', $table, $table->only(['name']), [], null, $userId);
            $table->delete();
        }, attempts: 3);
    }

    public function rotateToken(int $tableId, ?int $userId = null): RestaurantTable
    {
        return DB::transaction(function () use ($tableId, $userId) {
            $table = RestaurantTable::query()->whereKey($tableId)->lockForUpdate()->firstOrFail();
            $old = ['token_fingerprint' => hash('sha256', $table->token)];
            $table->forceFill(['token' => Str::random(64)])->save();
            $this->audit->record('table.qr_rotated', $table, $old, [
                'token_fingerprint' => hash('sha256', $table->token),
            ], 'QR token rotation', $userId);
            return $table;
        }, attempts: 3);
    }
}
