<?php

namespace App\\Http\\Controllers\\Admin;

use App\\Http\\Controllers\\Controller;
use App\\Models\\Ingredient;
use App\\Models\\Order;
use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;

class PanelNotificationController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'after_order_id' => ['nullable', 'integer', 'min:0'],
        ]);

        $orders = Order::query()
            ->with(['table:id,name', 'items:id,order_id,name,quantity'])
            ->where('id', '>', (int) ($data['after_order_id'] ?? 0))
            ->orderBy('id')
            ->limit(25)
            ->get()
            ->map(fn (Order $order) => [
                'id' => (int) $order->id,
                'number' => (string) $order->number,
                'source' => (string) $order->source,
                'table' => $order->table?->name,
                'customer_name' => (string) ($order->customer_name ?? ''),
                'items' => $order->items->map(fn ($item) => $item->quantity.'× '.$item->name)->implode('، '),
                'total' => (int) $order->total,
            ])->values();

        $lowStock = Ingredient::query()
            ->where('is_active', true)
            ->whereNotNull('low_stock_threshold')
            ->whereColumn('stock_quantity', '<=', 'low_stock_threshold')
            ->orderBy('name')
            ->get(['id', 'name', 'stock_quantity', 'low_stock_threshold', 'unit'])
            ->map(fn (Ingredient $ingredient) => [
                'id' => (int) $ingredient->id,
                'name' => (string) $ingredient->name,
                'stock_quantity' => (float) $ingredient->stock_quantity,
                'low_stock_threshold' => (float) $ingredient->low_stock_threshold,
                'unit' => (string) $ingredient->unit,
            ])->values();

        return response()->json(['data' => [
            'orders' => $orders,
            'low_stock' => $lowStock,
            'next_order_id' => (int) ($orders->last()['id'] ?? ($data['after_order_id'] ?? 0)),
        ]]);
    }
}
