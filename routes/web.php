<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\GilPanelController;
use App\Http\Controllers\PublicHomeController;
use App\Http\Controllers\PublicContactController;
use App\Http\Controllers\PublicOrderController;
use App\Http\Controllers\PublicReservationController;
use App\Http\Controllers\Integrations\OrderWebhookController;
use App\Http\Controllers\Admin\RecipesController;
use App\Http\Controllers\Admin\CashShiftController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ExpenseController;
use App\Http\Controllers\Admin\FeedbackController;
use App\Http\Controllers\Admin\InventoryController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MenuController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\PanelNotificationController;
use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Admin\PrintController;
use App\Http\Controllers\Admin\ReservationController;
use App\Http\Controllers\Admin\RestaurantTableController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Customer\MenuController as CustomerMenuController;
use App\Http\Controllers\Customer\AuthController as CustomerAuthController;
use App\Http\Controllers\Customer\AccountController as CustomerAccountController;
use App\Http\Controllers\Customer\FeedbackController as CustomerFeedbackController;
use Illuminate\Support\Facades\Route;

Route::get('/storage/site-media/{path}', [PublicHomeController::class, 'mediaFile'])
    ->where('path', '(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\\.(?:jpe?g|png|webp)');

Route::get('/', [PublicHomeController::class, 'home'])->name('home');
Route::get('/reserve', [PublicReservationController::class, 'create'])->name('public.reservations.create');
Route::post('/contact', [PublicContactController::class, 'store'])->middleware('throttle:5,1')->name('public.contact.store');
Route::post('/reserve/draft', [PublicReservationController::class, 'draft'])->middleware(['guest', 'throttle:5,1'])->name('public.reservations.draft');

Route::prefix('customer')->name('customer.')->middleware('guest')->group(function (): void {
    Route::get('/login', [CustomerAuthController::class, 'login'])->name('login');
    Route::post('/login', [CustomerAuthController::class, 'store'])->middleware('throttle:10,1')->name('login.store');
    Route::get('/register', [CustomerAuthController::class, 'register'])->name('register');
    Route::post('/register', [CustomerAuthController::class, 'registerStore'])->middleware('throttle:5,1')->name('register.store');
});

Route::middleware(['auth', 'can:access-customer'])->group(function (): void {
    Route::get('/account', [CustomerAccountController::class, 'show'])->name('customer.dashboard');
    Route::post('/account/feedback', [CustomerFeedbackController::class, 'store'])->middleware('throttle:5,1')->name('customer.feedback.store');
    Route::post('/customer/logout', [CustomerAuthController::class, 'destroy'])->name('customer.logout');
    Route::post('/reserve', [PublicReservationController::class, 'store'])->middleware('throttle:5,1')->name('public.reservations.store');
    Route::get('/reserve/received', [PublicReservationController::class, 'received'])->name('public.reservations.received');
});

Route::get('/menu', [PublicHomeController::class, 'menu'])->name('public.menu');
Route::post('/online-orders', [PublicOrderController::class, 'store'])->middleware('throttle:10,1')->name('public.orders.store');
Route::post('/api/integrations/orders/{provider}', [OrderWebhookController::class, 'store'])
    ->whereIn('provider', ['snappfood', 'partner'])
    ->middleware('throttle:60,1')
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class])
    ->name('integrations.orders.store');




Route::middleware('guest')->group(function () {
    Route::get('/admin/login', [AuthController::class, 'create'])->name('admin.login');
    Route::post('/admin/login', [AuthController::class, 'store'])->middleware('throttle:20,1')->name('admin.login.store');
});
Route::post('/admin/logout', [AuthController::class, 'destroy'])->middleware(['auth', 'can:access-admin'])->name('admin.logout');

Route::prefix('admin')->name('admin.')->middleware(['auth', 'can:access-admin'])->group(function () {
    Route::get('/', GilPanelController::class)->name('dashboard');

    Route::prefix('api')->name('api.')->group(function () {
        Route::post('/checkout', \App\Http\Controllers\Admin\PanelCheckoutController::class)->name('checkout');
        Route::get('/dashboard', DashboardController::class)->name('dashboard');

        Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('/notifications', PanelNotificationController::class)->name('notifications.index');
        Route::prefix('notification-inbox')->group(function () {
            Route::get('/', [\App\Http\Controllers\Admin\NotificationInboxController::class, 'index']);
            Route::get('/count', [\App\Http\Controllers\Admin\NotificationInboxController::class, 'count']);
            Route::post('/read-all', [\App\Http\Controllers\Admin\NotificationInboxController::class, 'readAll']);
            Route::post('/{id}/read', [\App\Http\Controllers\Admin\NotificationInboxController::class, 'read'])->whereUuid('id');
        });
        Route::post('/orders', [OrderController::class, 'store'])->name('orders.store');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::patch('/orders/{order}/status', [OrderController::class, 'transition'])->name('orders.transition');
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel'])->name('orders.cancel');

        Route::get('/orders/{order}/payments', [PaymentController::class, 'index'])->name('orders.payments.index');
        Route::post('/orders/{order}/payments', [PaymentController::class, 'store'])->name('orders.payments.store');
        Route::post('/payments/{payment}/refunds', [PaymentController::class, 'refund'])->name('payments.refunds.store');

        Route::get('/orders/{order}/invoice', [PrintController::class, 'invoice'])->name('orders.invoice');
        Route::get('/orders/{order}/receipt', [PrintController::class, 'receipt'])->name('orders.receipt');
        Route::get('/orders/{order}/kitchen-slip', [PrintController::class, 'kitchen'])->name('orders.kitchen');
        Route::post('/orders/{order}/print-log', [PrintController::class, 'log'])->name('orders.print-log');

        Route::get('/menu', [MenuController::class, 'index'])->name('menu.index');
        Route::get('/inventory-alerts', [RecipesController::class, 'alerts'])->name('inventory.alerts');
        Route::get('/inventory-consumption', [RecipesController::class, 'consumption'])->name('inventory.consumption');
        Route::get('/recipes', [RecipesController::class, 'index'])->name('recipes.index');
        Route::post('/ingredients', [RecipesController::class, 'storeIngredient'])->name('ingredients.store');
        Route::patch('/ingredients/{ingredient}', [RecipesController::class, 'updateIngredient'])->name('ingredients.update');
        Route::delete('/ingredients/{ingredient}', [RecipesController::class, 'destroyIngredient'])->name('ingredients.destroy');
        Route::post('/ingredients/{ingredient}/movements', [RecipesController::class, 'adjustIngredient'])->name('ingredients.movements.store');
        Route::put('/products/{product}/recipe', [RecipesController::class, 'saveRecipe'])->name('products.recipe.update');
        Route::get('/media', [MediaController::class, 'index'])->name('media.index');
        Route::post('/media', [MediaController::class, 'store'])->name('media.store');
        Route::delete('/media/{media}', [MediaController::class, 'destroy'])->name('media.destroy');
        Route::get('/products', [ProductController::class, 'index'])->name('products.index');





        Route::get('/inventory/movements', [InventoryController::class, 'movements'])->name('inventory.movements');
        Route::post('/inventory/adjustments', [InventoryController::class, 'adjust'])->name('inventory.adjustments.store');
        Route::post('/products', [ProductController::class, 'store'])->name('products.store');
        Route::patch('/products/{product}', [ProductController::class, 'update'])->name('products.update');
        Route::patch('/products/{product}/status', [ProductController::class, 'status'])->name('products.status');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');
        Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::patch('/categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');
        Route::get('/reports/sales', [ReportController::class, 'sales'])->name('reports.sales');
        Route::get('/tables', [RestaurantTableController::class, 'index'])->name('tables.index');
        Route::get('/table-requests', [RestaurantTableController::class, 'serviceRequests'])->name('table-requests.index');
        Route::patch('/table-requests/{tableRequest}', [RestaurantTableController::class, 'updateServiceRequest'])->name('table-requests.update');
        Route::put('/tables/layout', [RestaurantTableController::class, 'saveLayout'])->name('tables.layout.update');
        Route::post('/tables', [RestaurantTableController::class, 'store'])->name('tables.store');
        Route::delete('/tables/{table}', [RestaurantTableController::class, 'destroy'])->name('tables.destroy');
        Route::patch('/tables/{table}', [RestaurantTableController::class, 'update'])->name('tables.update');
        Route::post('/tables/{table}/rotate-qr', [RestaurantTableController::class, 'rotateToken'])->name('tables.rotate-qr');

        Route::get('/cash-shift', [CashShiftController::class, 'current'])->name('cash-shift.current');
        Route::post('/cash-shift/open', [CashShiftController::class, 'open'])->name('cash-shift.open');
        Route::post('/cash-shift/{cashShift}/close', [CashShiftController::class, 'close'])->name('cash-shift.close');
        Route::post('/cash-shift/{cashShift}/movements', [CashShiftController::class, 'movement'])->name('cash-shift.movements.store');
        Route::get('/expenses', [ExpenseController::class, 'index'])->name('expenses.index');
        Route::post('/expenses', [ExpenseController::class, 'store'])->name('expenses.store');
        Route::patch('/expenses/{expense}', [ExpenseController::class, 'update'])->name('expenses.update');
        Route::delete('/expenses/{expense}', [ExpenseController::class, 'destroy'])->name('expenses.destroy');
        Route::get('/reservations', [ReservationController::class, 'index'])->name('reservations.index');
        Route::post('/reservations', [ReservationController::class, 'store'])->name('reservations.store');
        Route::patch('/reservations/{reservation}', [ReservationController::class, 'update'])->name('reservations.update');
        Route::delete('/reservations/{reservation}', [ReservationController::class, 'destroy'])->name('reservations.destroy');
        Route::patch('/reservations/{reservation}/status', [ReservationController::class, 'transition'])->name('reservations.transition');
        Route::get('/feedback', [FeedbackController::class, 'index'])->name('feedback.index');
        Route::post('/feedback', [FeedbackController::class, 'store'])->name('feedback.store');
        Route::patch('/feedback/{feedback}/response', [FeedbackController::class, 'respond'])->name('feedback.respond');

        Route::get('/settings', [SettingsController::class, 'show'])->name('settings.show');
        Route::patch('/settings', [SettingsController::class, 'update'])->name('settings.update');
    });
});

// QR tokens are random capabilities scoped to a single table's menu.
Route::prefix('menu/{token}')->name('customer.menu.')->middleware('throttle:60,1')->group(function () {
    Route::post('/requests', [CustomerMenuController::class, 'serviceRequest'])->middleware('throttle:10,1')->name('requests.store');
    Route::get('/', [CustomerMenuController::class, 'show'])->name('show');
    Route::get('/data', [CustomerMenuController::class, 'data'])->name('data');
    Route::post('/orders', [CustomerMenuController::class, 'placeOrder'])->middleware('throttle:10,1')->name('orders.store');
});
