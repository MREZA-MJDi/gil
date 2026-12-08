<?php
namespace App\Services;

use App\Models\Ingredient;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PanelInboxSync
{
    public function sync(User $user): void
    {
        DB::transaction(function () use ($user) {
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $active = [];
            foreach (Order::query()->whereIn('status', ['new','confirmed','preparing'])->where('created_at', '<=', now()->subMinutes(15))->get(['id','number']) as $order) {
                $active['order:'.$order->id] = ['title'=>'سفارش نیازمند پیگیری','body'=>'سفارش شماره '.$order->number.' بیش از ۱۵ دقیقه در جریان است.','page'=>'ord'];
            }
            foreach (Ingredient::query()->where('is_active',true)->where(fn ($q) => $q->where('stock_quantity','<=',0)->orWhereColumn('stock_quantity','<=','low_stock_threshold'))->get(['id','name','stock_quantity','unit']) as $item) {
                $active['stock:'.$item->id] = ['title'=>$item->stock_quantity <= 0 ? 'اتمام موجودی' : 'کمبود موجودی','body'=>$item->name.' — '.$item->stock_quantity.' '.$item->unit,'page'=>'box'];
            }
            $existing = $user->notifications()->where('type','panel.condition')->get();
            foreach ($existing as $notification) {
                $data = $notification->data;
                if (!empty($data['resolved_at'])) continue;
                $key = $data['condition_key'] ?? '';
                if (isset($active[$key])) { unset($active[$key]); continue; }
                $data['resolved_at'] = now()->toISOString();
                $notification->update(['data'=>$data]);
            }
            foreach ($active as $key=>$data) {
                $user->notifications()->create(['id'=>(string) Str::uuid(),'type'=>'panel.condition','data'=>$data+['condition_key'=>$key]]);
            }
        }, 3);
    }
}
