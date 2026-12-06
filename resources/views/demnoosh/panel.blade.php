@if(in_array(request()->query('page'), ['pos','floor','kds','menu','settings','qr'], true))
@php($settings = \App\Models\RestaurantSetting::current())
<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="admin-root" content="{{ route('admin.dashboard') }}"><meta name="csrf-token" content="{{ csrf_token() }}"><meta name="currency-label" content="{{ $settings->currency_label }}"><meta name="restaurant-name" content="{{ $settings->name }}"><title>{{ $settings->name }} | پنل کافه رستوران</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;800&display=swap" rel="stylesheet">
@vite(['resources/css/demnoosh/panel.css', 'resources/js/panel-jalali-day.js'])</head><body><aside id="inventory-alerts" class="stock-alert" aria-live="polite" hidden></aside>@include('demnoosh.workspace')

@include('demnoosh.overlays')

<form id="logout" hidden method="POST" action="{{ route('admin.logout') }}">@csrf</form>
<script src="{{ asset('vendor/demnoosh/qrcode.js') }}"></script>
<script>
{!! file_get_contents(resource_path('js/demnoosh/foundation.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/start.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/dashboard.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/pos.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/floor.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/kitchen.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/reservations.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/inventory.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/menu.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/order-queue.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/views/customer-qr.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/navigation.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/checkout.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/connection.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/operations.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/forms.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/table-editor.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/menu-editor.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/order-actions.js')) !!}
{!! file_get_contents(resource_path('js/demnoosh/boot.js')) !!}
</script></body></html>

@else
@include('management.panel')
@endif
