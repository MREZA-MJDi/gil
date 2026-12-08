<?php

namespace App\Http\Controllers;

use App\Services\OrderService;
use App\Models\Product;
use App\Models\ProductOption;
use App\Models\RestaurantSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicOrderController extends Controller
{
    public function store(Request $request, OrderService $orders): JsonResponse
    {
        abort_unless(RestaurantSetting::current()->online_orders_enabled, 409, 'ثبت سفارش آنلاین در حال حاضر غیرفعال است.');

        $request->merge([
            'idempotency_key' => trim((string) $request->header('Idempotency-Key', $request->input('idempotency_key'))),
        ]);

        $data = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'items.*.options' => ['sometimes', 'array', 'max:20'],
            'items.*.options.*.id' => ['required', 'integer', 'exists:product_options,id'],
            'items.*.note' => ['nullable', 'string', 'max:500'],
            'customer_name' => ['required', 'string', 'max:150'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_note' => ['nullable', 'string', 'max:2000'],
            'payment_preference' => ['sometimes', 'string', 'in:cash,card_terminal,at_counter'],
            'order_context' => ['sometimes', 'string', 'in:website,colleague'],
            'idempotency_key' => ['required', 'string', 'min:16', 'max:64', 'regex:/^[A-Za-z0-9._:-]+$/'],
        ]);

        $context = $data['order_context'] ?? 'website';
        unset($data['order_context']);

        $data['channel'] = 'takeaway';
        $data['source'] = $context === 'colleague' ? 'colleague' : 'website';
        $data['discount'] = 0;
        $data['internal_note'] = 'ثبت مستقیم از منوی عمومی وب؛ تسویه هنگام تحویل یا در صندوق انجام شود.';

        if ($context === 'colleague') {
            $productIds = collect($data['items'])->pluck('product_id')->map(fn ($id) => (int) $id)->unique();
            $products = Product::query()->with('category:id,name')->whereIn('id', $productIds)->get()->keyBy('id');
            $subtotal = 0;

            foreach ($data['items'] as $item) {
                $product = $products->get((int) $item['product_id']);
                $categoryName = (string) ($product?->category?->name ?? '');
                abort_unless($product && (str_contains($categoryName, 'ناهار') || str_contains($categoryName, 'همکار')), 422, 'فقط محصولات دسته ناهار همکار شامل تخفیف همکار می‌شوند.');

                $optionIds = collect($item['options'] ?? [])->pluck('id')->map(fn ($id) => (int) $id);
                $optionTotal = $optionIds->isEmpty() ? 0 : (int) ProductOption::query()
                    ->where('product_id', $product->id)->where('is_active', true)->whereIn('id', $optionIds)->sum('price');
                $subtotal += ((int) $product->base_price + $optionTotal) * (int) $item['quantity'];
            }

            $data['discount'] = intdiv($subtotal * 15 + 50, 100);
            $data['internal_note'] = 'سفارش ناهار همکار؛ تخفیف ۱۵٪ به‌صورت سروری محاسبه شد.';
        }
        $data['customer_id'] = $request->user() && ! $request->user()->is_admin
            ? (int) $request->user()->id
            : null;

        $order = $orders->create($data, null);

        return response()->json(['data' => [
            'number' => $order->daily_number,
            'reference' => $order->number,
            'status' => $order->status->value,
            'payment_status' => $order->payment_status->value,
            'total' => (int) $order->total,
            'created_at' => $order->created_at?->toIso8601String(),
        ]], $order->wasRecentlyCreated ? 201 : 200);
    }
}
