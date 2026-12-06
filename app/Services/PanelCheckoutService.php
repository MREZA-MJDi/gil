<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Models\Order;
use Illuminate\Support\Facades\DB;

class PanelCheckoutService
{
    public function __construct(private OrderService $orders, private PaymentService $payments) {}

    public function checkout(array $data, int $userId): Order
    {
        return DB::transaction(function () use ($data, $userId) {
            $tender = $data['tender'];
            unset($data['tender']);
            $order = $this->orders->create($data, $userId);
            $total = (int) $order->total;
            $cash = match ($tender) {
                'cash' => $total,
                'split' => intdiv($total, 2),
                default => 0,
            };

            foreach (['cash' => $cash, 'card_terminal' => $total - $cash] as $method => $amount) {
                if ($amount > 0) {
                    $key = hash('sha256', $data['idempotency_key'].'/'.$method);
                    $this->payments->record($order->id, $amount, PaymentMethod::from($method), $key, userId: $userId);
                }
            }
            return $order->refresh()->load('items');
        }, attempts: 3);
    }
}
