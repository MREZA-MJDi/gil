<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="admin-root" content="{{ route('admin.dashboard') }}"><meta name="csrf-token" content="{{ csrf_token() }}"><meta name="currency-label" content="{{ \App\Models\RestaurantSetting::current()->currency_label }}"><meta name="restaurant-name" content="{{ \App\Models\RestaurantSetting::current()->name }}"><title>{{ \App\Models\RestaurantSetting::current()->name }} | پنل کافه رستوران</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;800&display=swap" rel="stylesheet">
@vite('resources/css/demnoosh/panel.css')</head><body>@include('demnoosh.workspace')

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
