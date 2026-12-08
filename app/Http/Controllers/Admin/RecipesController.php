<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use App\Models\IngredientInventoryMovement;
use App\Models\Product;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class RecipesController extends Controller
{
    public function alerts(Request $request): JsonResponse
    {
        return response()->json(Ingredient::query()
            ->where('is_active', true)->lowStock()->orderBy('name')
            ->orderBy('id')->paginate(min(25, max(1, $request->integer('per_page', 10))), ['id', 'name', 'stock_quantity', 'low_stock_threshold', 'unit', 'use_unit', 'use_ratio']));
    }

    public function index(): JsonResponse
    {
        $ingredients = Ingredient::query()->withCount(['products', 'movements'])->orderBy('name')->limit(500)->get([
            'id', 'name', 'unit', 'use_unit', 'use_ratio', 'pack_label', 'stock_quantity', 'low_stock_threshold', 'cost_per_unit', 'is_active', 'seed_key',
        ]);
        $products = Product::query()
            ->with(['category:id,name', 'recipeIngredients:id,name,unit,use_unit,use_ratio,cost_per_unit,is_active'])
            ->orderBy('name')->limit(200)->get(['id', 'category_id', 'name', 'base_price', 'status']);

        return response()->json(['data' => ['ingredients' => $ingredients, 'products' => $products]]);
    }

    public function storeIngredient(Request $request, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150', 'unique:ingredients,name'],
            'unit' => ['required', 'string', 'min:1', 'max:12'],
            'use_unit' => ['nullable', 'string', 'max:24'],
            'use_ratio' => ['nullable', 'numeric', 'gt:0', 'max:1000000'],
            'pack_label' => ['nullable', 'string', 'max:80'],
            'stock_quantity' => ['required', 'numeric', 'min:0', 'max:99999999999.999'],
            'low_stock_threshold' => ['nullable', 'numeric', 'min:0', 'max:99999999999.999'],
            'cost_per_unit' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $ingredient = DB::transaction(function () use ($data, $request, $audit) {
            $ingredient = Ingredient::query()->create([
                ...$data,
                'stock_quantity' => number_format((float) $data['stock_quantity'], 3, '.', ''),
                'low_stock_threshold' => isset($data['low_stock_threshold'])
                    ? number_format((float) $data['low_stock_threshold'], 3, '.', '') : null,
                'use_ratio' => $data['use_ratio'] ?? 1,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            if ((float) $ingredient->stock_quantity > 0) {
                IngredientInventoryMovement::query()->create([
                    'ingredient_id' => $ingredient->id,
                    'user_id' => $request->user()->id,
                    'movement_type' => 'opening',
                    'quantity_delta' => $ingredient->stock_quantity,
                    'stock_before' => '0.000',
                    'stock_after' => $ingredient->stock_quantity,
                    'reason' => 'ثبت موجودی اولیه ماده اولیه',
                ]);
            }

            $audit->record('ingredient.created', $ingredient, [], [
                'name' => $ingredient->name, 'unit' => $ingredient->unit,
                'stock_quantity' => $ingredient->stock_quantity, 'cost_per_unit' => $ingredient->cost_per_unit,
            ], null, $request->user()->id);

            return $ingredient;
        }, attempts: 3);

        return response()->json(['data' => $ingredient], 201);
    }

    public function updateIngredient(Request $request, Ingredient $ingredient, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150', Rule::unique('ingredients', 'name')->ignore($ingredient->id)],
            'unit' => ['required', 'string', 'min:1', 'max:12'],
            'use_unit' => ['nullable', 'string', 'max:24'],
            'use_ratio' => ['nullable', 'numeric', 'gt:0', 'max:1000000'],
            'pack_label' => ['nullable', 'string', 'max:80'],
            'low_stock_threshold' => ['nullable', 'numeric', 'min:0', 'max:99999999999.999'],
            'stock_quantity' => ['sometimes', 'numeric', 'min:0', 'max:99999999999.999'],
            'idempotency_key' => ['required_with:stock_quantity', 'string', 'min:16', 'max:64', 'regex:/^[A-Za-z0-9._:-]+$/'],
            'cost_per_unit' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'is_active' => ['required', 'boolean'],
        ]);

        $updated = DB::transaction(function () use ($data, $ingredient, $request, $audit) {
            $locked = Ingredient::query()->whereKey($ingredient->id)->lockForUpdate()->firstOrFail();
            if ($locked->unit !== $data['unit'] && ($locked->products()->exists() || $locked->movements()->exists())) {
                throw ValidationException::withMessages([
                    'unit' => 'واحد ماده‌ای که در رسپی یا سوابق انبار استفاده شده قابل تغییر نیست؛ ماده جدید بساز و رسپی را اصلاح کن.',
                ]);
            }

            $before = $locked->only(['name', 'unit', 'low_stock_threshold', 'cost_per_unit', 'is_active', 'stock_quantity']);
            $stockBeforeMilli = (int) round((float) $locked->stock_quantity * 1000);
            $stockAfterMilli = array_key_exists('stock_quantity', $data)
                ? (int) round((float) $data['stock_quantity'] * 1000)
                : $stockBeforeMilli;
            $movement = null;

            if (array_key_exists('stock_quantity', $data)) {
                $existing = IngredientInventoryMovement::query()
                    ->where('idempotency_key', $data['idempotency_key'])->first();
                $stockHash = hash('sha256', json_encode([
                    'ingredient_id' => $locked->id,
                    'stock_quantity' => number_format($stockAfterMilli / 1000, 3, '.', ''),
                ], JSON_THROW_ON_ERROR));
                if ($existing && !hash_equals((string) $existing->idempotency_hash, $stockHash)) {
                    throw ValidationException::withMessages([
                        'idempotency_key' => 'این کلید قبلاً برای اصلاح موجودی دیگری استفاده شده است.',
                    ]);
                }
                if ($existing) {
                    // A replay must never overwrite inventory movements made after the original request.
                    $stockAfterMilli = $stockBeforeMilli;
                }
                if (!$existing && $stockAfterMilli !== $stockBeforeMilli) {
                    $deltaMilli = $stockAfterMilli - $stockBeforeMilli;
                    $movement = IngredientInventoryMovement::query()->create([
                        'ingredient_id' => $locked->id,
                        'user_id' => $request->user()->id,
                        'movement_type' => $deltaMilli > 0 ? 'inbound' : 'outbound',
                        'quantity_delta' => number_format($deltaMilli / 1000, 3, '.', ''),
                        'stock_before' => number_format($stockBeforeMilli / 1000, 3, '.', ''),
                        'stock_after' => number_format($stockAfterMilli / 1000, 3, '.', ''),
                        'reason' => 'اصلاح موجودی همراه با ویرایش ماده اولیه',
                        'idempotency_key' => $data['idempotency_key'],
                        'idempotency_hash' => $stockHash,
                    ]);
                }
            }

            $locked->fill([
                ...$data,
                'stock_quantity' => number_format($stockAfterMilli / 1000, 3, '.', ''),
                'low_stock_threshold' => isset($data['low_stock_threshold'])
                    ? number_format((float) $data['low_stock_threshold'], 3, '.', '') : null,
                'use_ratio' => $data['use_ratio'] ?? 1,
            ])->save();

            $audit->record('ingredient.updated', $locked, $before, [
                'name' => $locked->name, 'unit' => $locked->unit,
                'low_stock_threshold' => $locked->low_stock_threshold,
                'cost_per_unit' => $locked->cost_per_unit, 'is_active' => $locked->is_active,
                'stock_quantity' => $locked->stock_quantity,
            ], $movement?->reason, $request->user()->id);

            return $locked;
        }, attempts: 3);

        return response()->json(['data' => $updated]);
    }


    public function destroyIngredient(Request $request, Ingredient $ingredient, AuditLogger $audit): JsonResponse
    {
        abort_if($ingredient->products()->exists(), 409, 'این ماده در رسپی محصول استفاده شده است؛ ابتدا رسپی‌ها را اصلاح کن.');
        abort_if($ingredient->movements()->exists(), 409, 'این ماده سابقه گردش موجودی دارد؛ برای حفظ تاریخچه، آن را غیرفعال کن.');

        $audit->record('ingredient.deleted', $ingredient, $ingredient->only([
            'name', 'unit', 'stock_quantity', 'cost_per_unit', 'is_active',
        ]), [], 'ingredient_delete', $request->user()->id);
        $ingredient->delete();

        return response()->json(['message' => 'ماده اولیه حذف شد.']);
    }

    public function adjustIngredient(Request $request, Ingredient $ingredient, AuditLogger $audit): JsonResponse
    {
        $request->merge([
            'idempotency_key' => trim((string) $request->header('Idempotency-Key', $request->input('idempotency_key'))),
        ]);
        $data = $request->validate([
            'direction' => ['required', Rule::in(['in', 'out'])],
            'quantity' => ['required', 'numeric', 'gt:0', 'max:99999999999.999'],
            'reason' => ['required', 'string', 'min:3', 'max:500'],
            'idempotency_key' => ['required', 'string', 'min:16', 'max:64', 'regex:/^[A-Za-z0-9._:-]+$/'],
        ]);

        $canonical = [
            'ingredient_id' => $ingredient->id, 'direction' => $data['direction'],
            'quantity' => number_format((float) $data['quantity'], 3, '.', ''), 'reason' => trim($data['reason']),
        ];
        $hash = hash('sha256', json_encode($canonical, JSON_THROW_ON_ERROR));

        $movement = DB::transaction(function () use ($data, $ingredient, $canonical, $hash, $request, $audit) {
            $existing = IngredientInventoryMovement::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                if (!hash_equals((string) $existing->idempotency_hash, $hash)) {
                    throw ValidationException::withMessages(['idempotency_key' => 'این کلید قبلاً برای حرکت انبار دیگری استفاده شده است.']);
                }
                return $existing;
            }

            $locked = Ingredient::query()->whereKey($ingredient->id)->lockForUpdate()->firstOrFail();
            $quantityMilli = (int) round((float) $canonical['quantity'] * 1000);
            $beforeMilli = (int) round((float) $locked->stock_quantity * 1000);
            $deltaMilli = $data['direction'] === 'in' ? $quantityMilli : -$quantityMilli;
            $afterMilli = $beforeMilli + $deltaMilli;

            if ($afterMilli < 0) {
                throw ValidationException::withMessages([
                    'quantity' => 'موجودی کافی نیست. موجودی فعلی: '.$locked->stock_quantity.' '.$locked->unit,
                ]);
            }

            $before = number_format($beforeMilli / 1000, 3, '.', '');
            $after = number_format($afterMilli / 1000, 3, '.', '');
            $locked->forceFill(['stock_quantity' => $after])->save();

            $movement = IngredientInventoryMovement::query()->create([
                'ingredient_id' => $locked->id, 'user_id' => $request->user()->id,
                'movement_type' => $data['direction'] === 'in' ? 'inbound' : 'outbound',
                'quantity_delta' => number_format($deltaMilli / 1000, 3, '.', ''),
                'stock_before' => $before, 'stock_after' => $after,
                'reason' => trim($data['reason']), 'idempotency_key' => $data['idempotency_key'],
                'idempotency_hash' => $hash,
            ]);

            $audit->record('ingredient.stock_adjusted', $locked, ['stock_quantity' => $before], [
                'stock_quantity' => $after, 'movement_type' => $movement->movement_type,
                'quantity_delta' => $movement->quantity_delta,
            ], $movement->reason, $request->user()->id);

            return $movement;
        }, attempts: 3);

        return response()->json(['data' => $movement->load('ingredient:id,name,unit,stock_quantity')], $movement->wasRecentlyCreated ? 201 : 200);
    }

    public function saveRecipe(Request $request, Product $product, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'ingredients' => ['present', 'array', 'max:100'],
            'ingredients.*.ingredient_id' => ['required', 'integer', 'distinct', 'exists:ingredients,id'],
            'ingredients.*.unit' => ['nullable', 'string', 'in:stock,use'],
            'ingredients.*.quantity' => ['required', 'numeric', 'gt:0', 'max:1000000'],
        ]);

        $updated = DB::transaction(function () use ($data, $product, $request, $audit) {
            $lockedProduct = Product::query()->whereKey($product->id)->lockForUpdate()->firstOrFail();
            $ids = collect($data['ingredients'])->pluck('ingredient_id')->map(fn ($id) => (int) $id)->unique()->sort()->values();
            $lockedIngredients = $ids->isEmpty() ? collect() : Ingredient::query()
                ->whereIn('id', $ids)->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            foreach ($ids as $id) {
                $ingredient = $lockedIngredients->get($id);
                if (!$ingredient || !$ingredient->is_active) {
                    throw ValidationException::withMessages(['ingredients' => 'همه مواد اولیه رسپی باید فعال باشند.']);
                }
            }

            $before = $lockedProduct->recipeIngredients()->get(['ingredients.id', 'ingredients.name'])
                ->map(fn ($item) => ['ingredient_id' => $item->id, 'name' => $item->name, 'quantity' => $item->pivot->quantity])
                ->values()->all();

            $sync = [];
            foreach ($data['ingredients'] as $line) {
                $ingredient = $lockedIngredients->get((int) $line['ingredient_id']);
                $quantity = (float) $line['quantity'];
                if (($line['unit'] ?? 'stock') === 'use') {
                    if (!$ingredient->use_unit || (float) $ingredient->use_ratio <= 0) {
                        throw ValidationException::withMessages(['ingredients' => 'واحد مصرف ماده را ابتدا تنظیم کنید.']);
                    }
                    $quantity /= (float) $ingredient->use_ratio;
                }
                if (round($quantity, 3) <= 0) throw ValidationException::withMessages(['ingredients' => 'مقدار مصرف کمتر از دقت انبار است؛ واحد پایه کوچک‌تر انتخاب کنید.']);
                $sync[(int) $line['ingredient_id']] = [
                    'quantity' => number_format($quantity, 3, '.', ''),
                ];
            }
            $lockedProduct->recipeIngredients()->sync($sync);

            $updatedProduct = $lockedProduct->load([
                'recipeIngredients:id,name,unit,cost_per_unit,is_active', 'category:id,name',
            ]);
            $audit->record('product.recipe_updated', $lockedProduct, ['ingredients' => $before], [
                'ingredients' => collect($data['ingredients'])->map(fn ($line) => [
                    'ingredient_id' => (int) $line['ingredient_id'],
                    'quantity' => number_format((float) $line['quantity'], 3, '.', ''),
                ])->values()->all(),
            ], null, $request->user()->id);

            return $updatedProduct;
        }, attempts: 3);

        return response()->json(['data' => $updated]);
    }

    /** Monthly purchased / consumed / wasted amounts per ingredient, from the movement ledger. */
    public function consumption(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        $from = now()->parse($data['from'])->startOfDay();
        $to = now()->parse($data['to'])->endOfDay();
        if ($from->diffInDays($to) > 366) {
            throw ValidationException::withMessages(['from' => 'بازه گزارش حداکثر یک سال است.']);
        }

        $rows = DB::table('ingredient_inventory_movements as m')
            ->join('ingredients as i', 'i.id', '=', 'm.ingredient_id')
            ->whereBetween('m.created_at', [$from, $to])
            ->groupBy('i.id', 'i.name', 'i.unit', 'i.use_unit', 'i.use_ratio', 'i.cost_per_unit')
            ->orderBy('i.name')
            ->select(['i.id', 'i.name', 'i.unit', 'i.use_unit', 'i.use_ratio', 'i.cost_per_unit'])
            ->selectRaw("COALESCE(SUM(CASE WHEN m.movement_type = 'inbound' THEN m.quantity_delta ELSE 0 END), 0) as purchased")
            ->selectRaw("-COALESCE(SUM(CASE WHEN m.movement_type IN ('order', 'order_cancelled') THEN m.quantity_delta ELSE 0 END), 0) as consumed")
            ->selectRaw("-COALESCE(SUM(CASE WHEN m.movement_type = 'outbound' THEN m.quantity_delta ELSE 0 END), 0) as wasted")
            ->get()
            ->map(fn ($row) => [
                'id' => (int) $row->id, 'name' => $row->name, 'unit' => $row->unit,
                'use_unit' => $row->use_unit, 'use_ratio' => (float) $row->use_ratio,
                'purchased' => (float) $row->purchased, 'consumed' => (float) $row->consumed, 'wasted' => (float) $row->wasted,
                'purchase_cost' => (int) round((float) $row->purchased * $row->cost_per_unit),
                'consumed_cost' => (int) round((float) $row->consumed * $row->cost_per_unit),
                'wasted_cost' => (int) round((float) $row->wasted * $row->cost_per_unit),
            ]);

        return response()->json(['data' => $rows]);
    }
}
