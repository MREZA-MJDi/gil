<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\CustomerFeedback;
use App\Enums\TransactionStatus;
use App\Models\CashShift;
use App\Models\Ingredient;
use Illuminate\Support\Facades\Cache;
use App\Models\Order;
use App\Models\Product;
use App\Models\Reservation;
use App\Models\RestaurantTableRequest;
use Illuminate\Support\Facades\DB;

class DashboardSummaryService
{
    /** Cached for a few seconds: several panel tabs polling at once cost one set of queries. */
    public function summary(): array
    {
        return Cache::remember('admin.dashboard.summary', 10, fn () => $this->build());
    }

    private function build(): array
    {
        $start = now()->startOfDay();
        $end = now()->endOfDay();

        // Keep dashboard totals in SQL: loading every order into PHP makes this
        // endpoint grow linearly with the number of orders created today.
        $todayOrders = Order::query()
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('COUNT(*) as orders_count')
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN status != ? THEN total ELSE 0 END), 0) as registered_sales',
                [OrderStatus::Cancelled->value],
            )
            ->first();

        $collected = (int) DB::table('payments')
            ->where('status', TransactionStatus::Succeeded->value)
            ->whereBetween('paid_at', [$start, $end])
            ->sum('amount');

        $refunded = (int) DB::table('refunds')
            ->whereBetween('refunded_at', [$start, $end])
            ->sum('amount');

        $paidTotals = DB::table('payments')
            ->select('order_id')
            ->selectRaw('SUM(amount) as paid_amount')
            ->where('status', TransactionStatus::Succeeded->value)
            ->groupBy('order_id');

        $refundTotals = DB::table('refunds')
            ->select('order_id')
            ->selectRaw('SUM(amount) as refunded_amount')
            ->groupBy('order_id');

        // Aggregate outstanding balances in the database instead of eager-loading
        // every unsettled order and its payment/refund collections into memory.
        $openInvoices = (int) Order::query()
            ->unsettled()
            ->where('orders.status', '!=', OrderStatus::Cancelled->value)
            ->leftJoinSub($paidTotals, 'payment_totals', 'payment_totals.order_id', '=', 'orders.id')
            ->leftJoinSub($refundTotals, 'refund_totals', 'refund_totals.order_id', '=', 'orders.id')
            ->selectRaw(
                'COALESCE(SUM(CASE
                    WHEN orders.total - COALESCE(payment_totals.paid_amount, 0)
                        + COALESCE(refund_totals.refunded_amount, 0) > 0
                    THEN orders.total - COALESCE(payment_totals.paid_amount, 0)
                        + COALESCE(refund_totals.refunded_amount, 0)
                    ELSE 0
                END), 0) as open_invoice_amount',
            )
            ->value('open_invoice_amount');

        $byStatus = Order::query()
            ->whereBetween('created_at', [$start, $end])
            ->select('status', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $recent = Order::query()
            ->select([
                'id', 'number', 'restaurant_table_id', 'channel', 'source',
                'external_provider', 'external_order_id', 'status',
                'payment_status', 'total', 'created_at',
            ])
            ->with('table:id,name')
            ->withCount('items')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(8)
            ->get();

        $pendingOrdersCount = Order::query()
            ->where('status', OrderStatus::New->value)
            ->count();

        $pendingReservationsCount = Reservation::query()
            ->where('status', 'pending')
            ->count();

        $pendingTableRequestsCount = RestaurantTableRequest::query()->where('status', 'new')->count();
        $recentTableRequests = RestaurantTableRequest::query()->with('table:id,name')->where('status', 'new')->orderByDesc('created_at')->limit(8)->get();

        $pendingFeedbackCount = CustomerFeedback::query()
            ->whereIn('status', ['new', 'in_progress'])
            ->count();

        $recentReservations = Reservation::query()
            ->with('table:id,name')
            ->whereIn('status', ['pending', 'confirmed'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(6)
            ->get([
                'id', 'reference', 'customer_name', 'phone', 'party_size',
                'restaurant_table_id', 'starts_at', 'status', 'source', 'created_at',
            ]);

        $lowStockProducts = Product::query()
            ->onMenu()
            ->lowStock()
            ->orderBy('stock_quantity')
            ->orderBy('id')
            ->limit(6)
            ->get(['id', 'name', 'stock_quantity', 'low_stock_threshold']);

        $popularFrom = now()->subDays(6)->startOfDay();
        $popularProducts = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereBetween('orders.created_at', [$popularFrom, $end])
            ->where('orders.status', '!=', OrderStatus::Cancelled->value)
            ->select('order_items.product_id', 'order_items.name')
            ->selectRaw('SUM(order_items.quantity) as units_sold')
            ->selectRaw('SUM(order_items.line_total) as gross_sales')
            ->groupBy('order_items.product_id', 'order_items.name')
            ->orderByDesc('units_sold')
            ->orderBy('order_items.name')
            ->limit(5)
            ->get()
            ->map(fn ($product) => [
                'product_id' => $product->product_id,
                'name' => $product->name,
                'units_sold' => (int) $product->units_sold,
                'gross_sales' => (int) $product->gross_sales,
            ]);

        $lowStockCount = Product::query()->onMenu()->lowStock()->count();
        $lowIngredients = Ingredient::query()->where('is_active', true)->lowStock()
            ->orderByRaw('CASE WHEN low_stock_threshold > 0 THEN stock_quantity / low_stock_threshold ELSE 0 END')
            ->limit(5)->get(['id', 'name', 'unit', 'use_unit', 'use_ratio', 'stock_quantity', 'low_stock_threshold']);
        $lowIngredientsCount = Ingredient::query()->where('is_active', true)->lowStock()->count();

        return [
            'period' => ['from' => $start->toIso8601String(), 'to' => $end->toIso8601String()],
            'activity' => $this->activity($start),
            'registered_sales' => (int) $todayOrders->registered_sales,
            'collections_net' => max(0, $collected - $refunded),
            'collections_gross' => $collected,
            'refunds' => $refunded,
            'orders_count' => (int) $todayOrders->orders_count,
            'orders_by_status' => $byStatus,
            'open_invoice_amount' => $openInvoices,
            'low_stock_count' => $lowStockCount,
            'low_stock_ingredients' => $lowIngredients,
            'low_stock_ingredients_count' => $lowIngredientsCount,
            'low_stock_products' => $lowStockProducts,
            'popular_products' => $popularProducts,
            'popular_products_period_days' => 7,
            'pending_orders_count' => $pendingOrdersCount,
            'pending_reservations_count' => $pendingReservationsCount,
            'pending_feedback_count' => $pendingFeedbackCount,
            'pending_table_requests_count' => $pendingTableRequestsCount,
            'recent_table_requests' => $recentTableRequests,
            'recent_reservations' => $recentReservations,
            'today_reservations_count' => Reservation::query()
                ->whereIn('status', ['pending', 'confirmed'])
                ->whereBetween('starts_at', [$start, $end])
                ->count(),
            'active_cash_shift' => CashShift::query()
                ->where('status', 'open')
                ->where('open_lock', true)
                ->first(['id', 'opened_at', 'opening_cash']),
            'recent_orders' => $recent,
        ];
    }

    private function activity(\Carbon\CarbonInterface $day): array
    {
        $today = $day->toDateString();
        $previous = $day->copy()->subWeek()->toDateString();
        $hours = $comparison = array_fill(0, 24, 0);
        $heat = array_fill(0, 84, 0);
        $channels = ['qr' => 0, 'in' => 0, 'on' => 0];
        $paid = 0;
        $bucket = DB::connection()->getDriverName() === 'pgsql'
            ? "to_char(created_at, 'YYYY-MM-DD HH24')"
            : 'substr(created_at, 1, 13)';
        $orders = DB::table('orders')
            ->whereBetween('created_at', [$day->copy()->subWeek(), $day->copy()->endOfDay()])
            ->where('status', '!=', OrderStatus::Cancelled->value)
            ->selectRaw("$bucket as hour_bucket, source, channel, payment_status, COUNT(*) as count_orders, SUM(total) as sales")
            ->groupByRaw("$bucket, source, channel, payment_status")
            ->get();
        foreach ($orders as $order) {
            $when = \Illuminate\Support\Carbon::createFromFormat('!Y-m-d H', $order->hour_bucket, config('app.timezone'));
            $date = $when->toDateString();
            $hour = $when->hour;
            if ($date === $previous) {
                $comparison[$hour] += (int) $order->sales;
                continue;
            }
            if ($hour >= 10 && $hour <= 21) {
                $heat[(($when->dayOfWeek + 1) % 7) * 12 + $hour - 10] += (int) $order->count_orders;
            }
            if ($date === $today) {
                $hours[$hour] += (int) $order->sales;
                $source = $order->source;
                $channel = $order->channel;
                $channels[$source === 'qr' ? 'qr' : ($channel === 'online' ? 'on' : 'in')] += (int) $order->count_orders;
                $paid += $order->payment_status === 'paid' ? (int) $order->count_orders : 0;
            }
        }

        $paidPercent = (int) round(100 * $paid / max(1, array_sum($channels)));

        return compact('hours', 'comparison', 'heat', 'channels', 'paid', 'paidPercent');
    }
}
