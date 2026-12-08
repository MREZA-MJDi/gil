<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\ReservationStatus;
use App\Models\Category;
use App\Models\CashShift;
use App\Models\CustomerFeedback;
use App\Models\Ingredient;
use App\Models\Order;
use App\Models\Product;
use App\Models\Reservation;
use App\Models\RestaurantSetting;
use App\Models\SiteMediaAsset;
use App\Models\RestaurantTable;
use App\Models\RestaurantTableRequest;
use Illuminate\Support\Facades\DB;

class GilPanelDataService
{
    public function payload(): array
    {
        $now = now();
        $start = $now->copy()->startOfDay();
        $end = $now->copy()->endOfDay();

        $categories = Category::query()->ordered()->get(['id', 'name', 'is_active']);
        $categoryIndex = $categories->values()->mapWithKeys(fn ($category, $index) => [$category->id => $index + 1]);

        $products = Product::query()
            ->with(['recipeIngredients:id,name,unit,cost_per_unit,is_active'])
            ->orderBy('sort_order')->orderBy('name')->limit(500)->get([
                'id', 'category_id', 'name', 'base_price', 'status', 'stock_quantity', 'low_stock_threshold', 'image_path',
            ]);

        $ingredients = Ingredient::query()->where('is_active', true)->orderBy('name')->limit(500)->get([
            'id', 'name', 'unit', 'use_unit', 'use_ratio', 'stock_quantity', 'low_stock_threshold', 'cost_per_unit',
        ]);
        $ingredientIndex = $ingredients->values()->mapWithKeys(fn ($ingredient, $index) => [$ingredient->id => $index]);

        $movementTotals = DB::table('ingredient_inventory_movements')
            ->whereIn('ingredient_id', $ingredients->pluck('id'))
            ->select('ingredient_id')
            ->selectRaw("COALESCE(SUM(CASE WHEN movement_type = 'inbound' THEN quantity_delta ELSE 0 END), 0) as purchased")
            ->selectRaw("COALESCE(SUM(CASE WHEN movement_type IN ('order', 'order_cancelled') THEN -quantity_delta ELSE 0 END), 0) as consumed")
            ->groupBy('ingredient_id')->get()->keyBy('ingredient_id');

        $tables = RestaurantTable::query()
            ->orderBy('id')
            ->withCount(['orders as open_orders_count' => fn ($query) => $query->whereNotIn('status', [
                OrderStatus::Delivered->value, OrderStatus::Cancelled->value,
            ])])
            ->withCount(['orders as today_count' => fn ($q) => $q->whereBetween('created_at', [$start,$end])])
            ->withSum(['orders as today_total' => fn ($q) => $q->whereBetween('created_at', [$start,$end])->where('status','!=','cancelled')], 'total')
            ->orderBy('id')->get();

        $activeReservations = Reservation::query()
            ->whereIn('status', [
                ReservationStatus::Pending->value,
                ReservationStatus::Confirmed->value,
                ReservationStatus::Arrived->value,
            ])
            ->whereBetween('starts_at', [$start, $end])
            ->get(['id', 'restaurant_table_id', 'customer_name', 'party_size', 'starts_at', 'status']);

        $reservationsByTable = $activeReservations->keyBy('restaurant_table_id');

        $todayOrders = Order::query()->whereBetween('created_at', [$start, $end]);
        $todaySummary = (clone $todayOrders)->selectRaw('COUNT(*) as count')
            ->selectRaw("COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) as sales")
            ->selectRaw('COALESCE(AVG(CASE WHEN status != ? THEN total END), 0) as average', [OrderStatus::Cancelled->value])
            ->first();

        $recentOrders = Order::query()
            ->with(['table:id,name', 'items:id,order_id,name,quantity'])
            ->whereNotIn('status', [OrderStatus::Delivered->value, OrderStatus::Cancelled->value])
            ->latest('created_at')->latest('id')->limit(100)->get();

        $activeOrders = $recentOrders;
        $onlineSources = ['website', 'partner', 'colleague', 'qr', 'snappfood'];
        $onlineToday = (clone $todayOrders)->whereIn('source', $onlineSources);
        $onlineOrders = Order::query()->with(['items:id,order_id,name,quantity', 'table:id,name'])
            ->whereIn('source', $onlineSources)
            ->where(fn ($query) => $query->whereNotIn('status', ['delivered', 'cancelled'])->orWhereBetween('created_at', [$start, $end]))
            ->orderByRaw("CASE WHEN status IN ('delivered', 'cancelled') THEN 1 ELSE 0 END")
            ->latest('created_at')->latest('id')->limit(100)->get();

        $lowIngredients = $ingredients->filter(fn ($ingredient) =>
            $ingredient->low_stock_threshold !== null
            && (float) $ingredient->stock_quantity <= (float) $ingredient->low_stock_threshold
        )->values();

        $popularRows = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereBetween('orders.created_at', [$now->copy()->subDays(6)->startOfDay(), $end])
            ->where('orders.status', '!=', OrderStatus::Cancelled->value)
            ->select('order_items.name')
            ->selectRaw('SUM(order_items.quantity) as units')
            ->selectRaw('SUM(order_items.line_total) as gross')
            ->groupBy('order_items.name')->orderByDesc('units')->limit(5)->get();

        $weeklyRows = Order::query()->whereBetween('created_at', [$now->copy()->subDays(6)->startOfDay(), $end])
            ->where('status', '!=', OrderStatus::Cancelled->value)
            ->selectRaw('DATE(created_at) as day')
            ->selectRaw('SUM(total) as amount')
            ->groupBy('day')->get()->keyBy('day');

        $driver = DB::connection()->getDriverName();
        $hourExpression = match ($driver) {
            'sqlite' => "CAST(strftime('%H', created_at) AS INTEGER)",
            'pgsql' => 'CAST(EXTRACT(HOUR FROM created_at) AS INTEGER)',
            default => 'HOUR(created_at)',
        };
        $weekdayExpression = match ($driver) {
            'sqlite' => "(CAST(strftime('%w', created_at) AS INTEGER) + 1)",
            'pgsql' => '(CAST(EXTRACT(DOW FROM created_at) AS INTEGER) + 1)',
            default => 'DAYOFWEEK(created_at)',
        };
        $hourRows = Order::query()->whereBetween('created_at', [$start, $end])
            ->where('status', '!=', OrderStatus::Cancelled->value)
            ->selectRaw("$hourExpression as hour")
            ->selectRaw('SUM(total) as amount')
            ->groupByRaw($hourExpression)->get()->keyBy('hour');

        $paymentRows = DB::table('payments')->where('status', 'succeeded')
            ->whereBetween('paid_at', [$start, $end])
            ->select('method')->selectRaw('SUM(amount) as amount')->groupBy('method')->get();
        $paymentTotal = max(1, (int) $paymentRows->sum('amount'));
        $payments = ['card_terminal' => 0, 'cash' => 0, 'online' => 0, 'other' => 0];
        foreach ($paymentRows as $payment) {
            $key = in_array($payment->method, ['cash', 'online', 'card_terminal'], true) ? $payment->method : 'other';
            $payments[$key] += (int) $payment->amount;
        }

        $sourceCounts = (clone $todayOrders)->select('source')->selectRaw('COUNT(*) as total')->groupBy('source')->pluck('total', 'source');
        $settings = RestaurantSetting::current();
        $cashShift = CashShift::query()->where('status', 'open')->where('open_lock', true)->first();
        $cashShiftData = $cashShift ? [
            'id' => (int) $cashShift->id,
            'cashier_name' => (string) $cashShift->cashier_name,
            'opening_cash' => (int) $cashShift->opening_cash,
            'cash_in_total' => (int) $cashShift->movements()->where('direction', 'in')->sum('amount'),
            'cash_out_total' => (int) $cashShift->movements()->where('direction', 'out')->sum('amount'),
            'movements' => $cashShift->movements()->latest('occurred_at')->limit(6)->get([
                'direction', 'type', 'amount', 'reason', 'occurred_at',
            ])->map(fn ($movement) => [
                'direction' => (string) $movement->direction,
                'type' => (string) $movement->type,
                'amount' => (int) $movement->amount,
                'reason' => (string) ($movement->reason ?? ''),
                'occurred_at' => $movement->occurred_at?->toIso8601String(),
            ])->values()->all(),
        ] : null;
        if ($cashShiftData) {
            $cashShiftData['expected_cash'] = $cashShiftData['opening_cash'] + $cashShiftData['cash_in_total'] - $cashShiftData['cash_out_total'];
        }
        $tableRequests = RestaurantTableRequest::query()->with('table:id,name')->whereIn('status', ['new', 'in_progress'])->orderByRaw("CASE status WHEN 'new' THEN 0 ELSE 1 END")->orderByDesc('created_at')->limit(20)->get();
        $brandLogo = SiteMediaAsset::query()->where('slot', 'brand_logo')->first();
        $feedbackAverage = (float) CustomerFeedback::query()->whereNotNull('rating')->avg('rating');

        $expenseRows = DB::table('expenses')->where('is_paid', true)->whereBetween('paid_at', [$start, $end])
            ->select('category')->selectRaw('SUM(amount) as amount')->groupBy('category')->get()->keyBy('category');
        $expenseBuckets = [
            (int) (($expenseRows['ingredients']->amount ?? 0) + ($expenseRows['packaging']->amount ?? 0)),
            (int) ($expenseRows['payroll']->amount ?? 0),
            (int) ($expenseRows['rent']->amount ?? 0),
            (int) (($expenseRows['utilities']->amount ?? 0) + ($expenseRows['repairs']->amount ?? 0)
                + ($expenseRows['transport']->amount ?? 0) + ($expenseRows['other']->amount ?? 0)),
        ];
        $expenses = array_sum($expenseBuckets);
        $durationExpression = match ($driver) {
            'sqlite' => 'AVG((julianday(status_changed_at) - julianday(created_at)) * 1440)',
            'pgsql' => 'AVG(EXTRACT(EPOCH FROM (status_changed_at - created_at)) / 60)',
            default => 'AVG(TIMESTAMPDIFF(MINUTE, created_at, status_changed_at))',
        };
        $deliveryAverage = (int) Order::query()->where('status', OrderStatus::Delivered->value)->whereIn('source', $onlineSources)
            ->whereBetween('created_at', [$start, $end])
            ->whereNotNull('status_changed_at')
            ->selectRaw("$durationExpression as minutes")
            ->value('minutes');

        $reservations = Reservation::query()->with('table:id,name')
            ->whereBetween('starts_at', [$start, $end])
            ->whereNotIn('status', [ReservationStatus::Cancelled->value, ReservationStatus::NoShow->value])
            ->orderBy('starts_at')->limit(100)->get();

        $heatmap = array_fill(0, 7, array_fill(0, 8, 0));
        $heatRows = Order::query()->whereBetween('created_at', [$now->copy()->subDays(6)->startOfDay(), $end])
            ->where('status', '!=', OrderStatus::Cancelled->value)
            ->selectRaw("$weekdayExpression as weekday")
            ->selectRaw("FLOOR($hourExpression / 2) as slot")
            ->selectRaw('COUNT(*) as total')->groupByRaw("$weekdayExpression, FLOOR($hourExpression / 2)")->get();
        foreach ($heatRows as $row) {
            $day = ((int) $row->weekday) % 7;
            $slot = (int) $row->slot - 4;
            if ($slot >= 0 && $slot < 8) $heatmap[$day][$slot] = (int) $row->total;
        }

        return [
            'CATS' => array_merge(['همه'], $categories->pluck('name')->all()),
            'categoryIds' => $categories->pluck('id')->map(fn ($id) => (int) $id)->all(),
            // POS receives every product, including unavailable and out-of-stock items,
            // so staff can see why an item cannot be sold instead of seeing an empty catalogue.
            'M' => $products->map(fn ($product) => [
                $product->name,
                (int) ($categoryIndex[$product->category_id] ?? 0),
                (int) $product->base_price,
                $product->image_url,
                $product->status->value === 'active'
                    && (bool) ($categories->firstWhere('id', $product->category_id)?->is_active)
                    && ($product->stock_quantity === null || (int) $product->stock_quantity > 0),
                $product->stock_quantity === null ? null : (int) $product->stock_quantity,
                (string) ($product->unit ?? 'عدد'),
            ])->values()->all(),
            'productIds' => $products->pluck('id')->map(fn ($id) => (int) $id)->all(),
            'AV' => $products->map(fn ($product) => $product->status->value === 'active'
                && (bool) ($categories->firstWhere('id', $product->category_id)?->is_active)
                && ($product->stock_quantity === null || (int) $product->stock_quantity > 0)
            )->values()->all(),
            'TB' => $tables->map(function ($table) use ($reservationsByTable) {
                $reservation = $reservationsByTable->get($table->id);
                $status = ! $table->is_active ? 'inactive' : ($table->open_orders_count > 0 ? 'busy' : ($reservation ? 'res' : 'free'));
                return [$status, (int) $table->open_orders_count];
            })->values()->all(),
            'tableIds' => $tables->pluck('id')->map(fn ($id) => (int) $id)->all(),
            'fixtures' => $settings->floor_fixtures,
            'layout' => $tables->map(fn ($table) => [
                'name'=>$table->name, 'image'=>$table->image_path ? asset('storage/'.$table->image_path) : null, 'count'=>(int)$table->today_count, 'total'=>(int)$table->today_total,
                'x' => (int) ($table->pos_x ?? 10), 'y' => (int) ($table->pos_y ?? 15),
                's' => ['round' => 0, 'square' => 1, 'long' => 2][$table->shape] ?? 1,
                'k' => (int) $table->seats,
            ])->values()->all(),
            'LOW' => $lowIngredients->map(fn ($ingredient) => [
                $ingredient->name,
                number_format((float) $ingredient->stock_quantity, 3).' '.$ingredient->unit,
                (float) $ingredient->stock_quantity,
            ])->values()->all(),
            'HRS' => collect(range(8, 23))->map(fn ($hour) => (int) ($hourRows[$hour]->amount ?? 0))->all(),
            'INV' => $ingredients->map(fn ($ingredient) => [
                $ingredient->name, $ingredient->unit, (float) $ingredient->stock_quantity,
                (float) ($ingredient->low_stock_threshold ?? 0), (int) $ingredient->cost_per_unit,
                (float) ($movementTotals[$ingredient->id]->purchased ?? 0),
                (float) ($movementTotals[$ingredient->id]->consumed ?? 0),
                $ingredient->use_unit, (float) $ingredient->use_ratio,
            ])->values()->all(),
            'ingredientIds' => $ingredients->pluck('id')->map(fn ($id) => (int) $id)->all(),
            'RC' => $products->map(fn ($product) => $product->recipeIngredients
                ->filter(fn ($ingredient) => isset($ingredientIndex[$ingredient->id]))
                ->map(fn ($ingredient) => [
                    (int) $ingredientIndex[$ingredient->id], (float) $ingredient->pivot->quantity,
                ])->values()->all())->values()->all(),
            'RES' => $reservations->map(fn ($reservation) => [
                $reservation->starts_at->format('H:i'), $reservation->table?->name ?? 'بدون میز',
                $reservation->customer_name, (int) $reservation->party_size,
                $reservation->status->value !== ReservationStatus::Pending->value,
                (int) ($reservation->restaurant_table_id ?? 0), $reservation->phone,
                $reservation->starts_at->toDateString(), $reservation->starts_at->format('H:i'),
                (int) $reservation->duration_minutes, $reservation->notes,
            ])->values()->all(),
            'reservationIds' => $reservations->pluck('id')->map(fn ($id) => (int) $id)->all(),
            'ONL' => $onlineOrders->map(fn ($order) => $this->onlineOrder($order))->values()->all(),
            'orders' => $activeOrders->map(fn ($order) => $this->orderCard($order))->values()->all(),
            'metrics' => [
                'sales' => (int) $todaySummary->sales,
                'nextNumber' => (int) (DB::table('daily_order_sequences')->where('business_date', now('Asia/Tehran')->toDateString())->value('last_number') ?? 0) + 1,
                'notificationCursor' => (int) (Order::query()->max('id') ?? 0),
                'average' => (int) $todaySummary->average,
                'rating' => round($feedbackAverage, 1),
                'onlineSales' => (int) (clone $onlineToday)->where('status', '!=', 'cancelled')->sum('total'),
                'onlineCount' => (int) (clone $onlineToday)->count(),
                'deliveryTime' => max(0, $deliveryAverage),
                'snappfoodOrderUrl' => config('services.snappfood.order_url'),
                'snappfoodCount' => (int) ($sourceCounts['snappfood'] ?? 0),
                'channels' => [
                    (int) ($sourceCounts['website'] ?? 0),
                    (int) ($sourceCounts['partner'] ?? 0) + (int) ($sourceCounts['colleague'] ?? 0),
                    (int) ($sourceCounts['qr'] ?? 0),
                ],
                'weekly' => collect(range(6, 0))->map(fn ($days) => (int) ($weeklyRows[$now->copy()->subDays($days)->toDateString()]->amount ?? 0))->all(),
                'waterfall' => [(int) $todaySummary->sales, -$expenseBuckets[0], -$expenseBuckets[1], -$expenseBuckets[2], -$expenseBuckets[3], (int) $todaySummary->sales - $expenses],
                'payments' => array_values(array_map(fn ($amount) => round($amount / $paymentTotal * 100, 1), $payments)),
                'reportPaymentAmounts' => array_values($payments),
                'reportCollections' => (int) $paymentRows->sum('amount'),
                'reportRefunds' => (int) DB::table('refunds')->whereBetween('refunded_at', [$start, $end])->sum('amount'),
                'reportExpenses' => $expenseBuckets,
                'reportDays' => collect(range(6, 0))->map(fn ($days) => $now->copy()->subDays($days)->toDateString())->all(),
                'popular' => $popularRows->map(fn ($row) => [$row->name, (int) $row->units, min(120, (int) $row->units * 5)])->values()->all(),
                'popularity' => $popularRows->pluck('units')->map(fn ($value) => (int) $value)->all(),
                'reservationHours' => $reservations->map(fn ($reservation) => (float) $reservation->starts_at->format('G') + ((int) $reservation->starts_at->format('i') / 60))->values()->all(),
                'deliveryConfigured' => false,
                'taxRate' => $settings->tax_basis_points / 100,
                'heatmap' => $heatmap,
            ],
            'tableRequests' => $tableRequests->map(fn ($request) => ['id' => (int) $request->id, 'table' => (string) ($request->table?->name ?? 'میز حذف‌شده'), 'type' => $request->type, 'status' => $request->status, 'created_at' => $request->created_at?->toIso8601String()])->values()->all(),
            'qrImages' => $tables->values()->mapWithKeys(fn ($table, $index) => [
                $index + 1 => 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data='.urlencode($table->menuUrl()),
            ])->all(),
            'qrUrls' => $tables->map(fn ($table) => parse_url($table->menuUrl(), PHP_URL_PATH))->values()->all(),
            'accepting' => (bool) $settings->online_orders_enabled,
            'cashShift' => $cashShiftData,
            'settings' => [
                'name' => (string) $settings->name,
                'phone' => (string) ($settings->phone ?? ''),
                'address' => (string) ($settings->address ?? ''),
                'currency_label' => 'تومان',
                'currency_locked' => Product::query()->exists() || Order::query()->exists(),
                'tax_basis_points' => (int) $settings->tax_basis_points,
                'service_basis_points' => (int) $settings->service_basis_points,
                'receipt_footer' => (string) ($settings->receipt_footer ?? ''),
                'paper_width' => (int) $settings->paper_width,
                'customer_menu_enabled' => (bool) $settings->customer_menu_enabled,
                'online_orders_enabled' => (bool) $settings->online_orders_enabled,
                'brand_logo_url' => $brandLogo?->url,
                'brand_logo_id' => $brandLogo?->id ? (int) $brandLogo->id : null,
                'media_assets' => SiteMediaAsset::query()->get()->keyBy('slot')->map(fn ($asset) => [
                    'id' => (int) $asset->id,
                    'url' => $asset->url,
                    'alt_text' => (string) ($asset->alt_text ?? ''),
                ])->all(),
            ],
        ];
    }

    private function orderCard(Order $order): array
    {
        $status = $order->status->value;
        return [
            'id' => (int) $order->id,
            'daily_number' => (int) $order->daily_number,
            'status' => $status,
            'created_at' => $order->created_at->timestamp,
            'amt' => (int) $order->total,
            'table_id' => (int)$order->restaurant_table_id,
            't' => $order->table?->name ?? ($order->channel === 'takeaway' ? 'بیرون‌بر' : 'سفارش'),
            'm' => max(0, (int) $order->created_at->diffInMinutes(now())),
            's' => match ($status) {
                'new' => 0, 'confirmed', 'preparing' => 1, 'ready' => 2, default => 2,
            },
            'i' => $order->items->map(fn ($item) => $item->quantity.'× '.$item->name)->implode('، '),
        ];
    }

    private function onlineOrder(Order $order): array
    {
        return [
            'id' => (int) $order->id,
            'daily_number' => (int) $order->daily_number,
            'ch' => match ($order->source) {
                'snappfood' => 'اسنپ‌فود', 'website' => 'سایت', 'partner', 'colleague' => 'همکار', 'qr' => 'QR میز', default => 'سفارش آنلاین',
            },
            'tp' => match ($order->channel) { 'takeaway' => 'بیرون‌بر', 'dine_in' => 'داخل سالن', default => 'سفارش' },
            'status' => $order->status->value,
            'number' => (string) $order->number,
            'a' => $order->customer_name ?: ($order->table?->name ?? 'بدون نشانی'),
            'd' => 0,
            'i' => $order->items->map(fn ($item) => $item->quantity.'× '.$item->name)->implode('، '),
            'amt' => (int) $order->total,
            'st' => match ($order->status->value) {
                'new' => 0, 'confirmed', 'preparing' => 1, 'ready' => 2, 'delivered' => 3, default => 4,
            },
            't' => max(0, (int) $order->created_at->diffInMinutes(now())),
        ];
    }
}
