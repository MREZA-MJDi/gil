<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\CustomerFeedback;
use App\Models\Product;
use App\Models\Order;
use App\Models\RestaurantSetting;
use App\Models\SiteMediaAsset;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicHomeController extends Controller
{
    public function home(Request $request): View
    {
        $settings = RestaurantSetting::current();
        $categories = Category::query()->active()->ordered()->withCount([
            'products as available_products_count' => fn ($query) => $query
                ->where('status', ProductStatus::Active->value)
                ->where(fn ($stock) => $stock->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0)),
        ])->get(['id', 'name']);
        $products = Product::query()->onMenu()
            ->where(fn ($stock) => $stock->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0))
            ->with(['category:id,name', 'options' => fn ($options) => $options->where('is_active', true)->orderBy('sort_order')])
            ->orderBy('sort_order')->orderBy('name')->orderBy('id')
            ->get(['id', 'category_id', 'name', 'description', 'base_price', 'image_path', 'preparation_time_minutes', 'stock_quantity']);

        $site = $this->siteData($settings, $categories, $products, $request->user());
        $media = $this->media();

        return view('site', compact('settings', 'site', 'categories', 'products', 'media'))->with('initialPage', 'home');
    }

    public function menu(Request $request): View
    {
        $settings = RestaurantSetting::current();
        $categories = Category::query()->active()->ordered()->withCount([
            'products as available_products_count' => fn ($query) => $query
                ->where('status', ProductStatus::Active->value)
                ->where(fn ($stock) => $stock->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0)),
        ])->with([
            'products' => fn ($query) => $query
                ->where('status', ProductStatus::Active->value)
                ->where(fn ($stock) => $stock->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0))
                ->with(['options' => fn ($options) => $options->where('is_active', true)->orderBy('sort_order')])
                ->orderBy('sort_order')->orderBy('name'),
        ])->get();

        $products = $categories->flatMap(fn (Category $category) => $category->products);
        $site = $this->siteData($settings, $categories, $products);
        $media = $this->media();

        return view('site', compact('settings', 'site', 'categories', 'products', 'media'))->with('initialPage', 'menu');
    }

    public function mediaFile(string $path): BinaryFileResponse
    {
        $key = 'site-media/'.$path;
        abort_unless(SiteMediaAsset::where('path', $key)->exists(), 404);
        $file = Storage::disk('public')->path($key);
        abort_unless(is_file($file), 404);

        return response()->file($file, ['X-Content-Type-Options' => 'nosniff']);
    }

    private function media(): array
    {
        return SiteMediaAsset::query()->get()->mapWithKeys(fn (SiteMediaAsset $asset) => [
            $asset->slot => ['url' => $asset->url, 'alt_text' => $asset->alt_text],
        ])->all();
    }

    private function hourDecimal(string $value): float
    {
        [$hour, $minute] = array_pad(explode(':', $value, 2), 2, '0');

        return (int) $hour + ((int) $minute / 60);
    }

    private function categoryLabel(string $name): string
    {
        return match (true) {
            str_contains($name, 'صبح') => 'صبحونه',
            str_contains($name, 'برانچ') => 'برانچ',
            str_contains($name, 'کیک'), str_contains($name, 'دسر') => 'کیک و دسر',
            str_contains($name, 'نوشیدنی') => 'نوشیدنی',
            str_contains($name, 'ناهار'), str_contains($name, 'همکار') => 'ناهار همکار',
            default => $name,
        };
    }

    private function productEmoji(string $categoryName): string
    {
        return match (true) {
            str_contains($categoryName, 'صبح') => '🍳',
            str_contains($categoryName, 'برانچ') => '🥞',
            str_contains($categoryName, 'کیک'), str_contains($categoryName, 'دسر') => '🍰',
            str_contains($categoryName, 'نوشیدنی') => '🥤',
            str_contains($categoryName, 'ویژه') => '🍲',
            str_contains($categoryName, 'ناهار'), str_contains($categoryName, 'همکار') => '🍛',
            default => '🍽️',
        };
    }

    private function siteData(RestaurantSetting $settings, $categories, $products, $customer = null): array
    {
        $categoryNames = $categories->mapWithKeys(fn (Category $category) => [(int) $category->id => $category->name]);
        $weekNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
        $businessHours = data_get($settings->homepage_content, 'business_hours');
        if (! is_array($businessHours) || count($businessHours) !== 7) {
            $businessHours = array_fill(0, 7, ['open' => '08:00', 'close' => '22:00', 'closed' => false]);
        }
        $businessHours = array_values($businessHours);
        $hours = array_map(fn (array $day) => [$this->hourDecimal($day['open'] ?? '08:00'), $this->hourDecimal($day['close'] ?? '22:00')], $businessHours);
        $defaultWeeklyMenu = [
            ['dish' => 'عدس‌پلو با کشمش', 'e' => '🍛', 'price' => 165000, 'closed' => false],
            ['dish' => 'ماکارونی خونگی', 'e' => '🍝', 'price' => 150000, 'closed' => false],
            ['dish' => 'کتلت مامان‌پز', 'e' => '🥙', 'price' => 155000, 'closed' => false],
            ['dish' => 'قیمه با سیب‌زمینی', 'e' => '🍛', 'price' => 175000, 'closed' => false],
            ['dish' => 'لوبیاپلو', 'e' => '🍲', 'price' => 160000, 'closed' => false],
            ['dish' => 'کوکوسبزی و شیرازی', 'e' => '🥗', 'price' => 145000, 'closed' => false],
            ['dish' => 'تعطیل؛ فقط برانچ خونوادگی', 'e' => '🧺', 'price' => 0, 'closed' => true],
        ];
        $weeklyMenu = data_get($settings->homepage_content, 'weekly_menu');
        if (! is_array($weeklyMenu) || count($weeklyMenu) !== 7) {
            $weeklyMenu = $defaultWeeklyMenu;
        }
        $week = array_map(fn (array $day, int $index) => [
            'd' => $weekNames[$index],
            'closed' => (bool) ($day['closed'] ?? false),
            'dish' => (string) ($day['dish'] ?? ''),
            'e' => (string) ($day['e'] ?? '🍽️'),
            'price' => (int) ($day['price'] ?? 0),
        ], array_values($weeklyMenu), array_keys($weekNames));
        $specialProductId = data_get($settings->homepage_content, 'special_product_id');
        $specialProduct = $products->firstWhere('id', $specialProductId) ?? $products->first(function (Product $product) use ($categoryNames): bool {
            return str_contains((string) $categoryNames->get((int) $product->category_id, ''), 'ویژه');
        });

        return [
            'brand' => [
                'name' => $settings->name,
                'tagline' => '',
                'phone' => $settings->phone,
                'address' => $settings->address,
                'currency_label' => $settings->currency_label,
            ],
            'cats' => array_merge(
                ['special' => '🔥 ویژه امروز'],
                $categories->reject(fn (Category $category) => str_contains($category->name, 'ویژه'))
                    ->mapWithKeys(fn (Category $category) => [(string) $category->id => $this->categoryLabel($category->name)])
                    ->all(),
            ),
            'special_product_id' => $specialProduct?->id ? (int) $specialProduct->id : null,
            'special' => $specialProduct ? [
                'id' => (int) $specialProduct->id,
                'name' => $specialProduct->name,
                'description' => $specialProduct->description,
                'price' => (int) $specialProduct->base_price,
                'stock_quantity' => $specialProduct->stock_quantity,
            ] : null,
            'hours' => $hours,
            'week' => $week,
            'colleague_products' => $products->filter(function (Product $product) use ($categoryNames): bool {
                $categoryName = (string) $categoryNames->get((int) $product->category_id, '');
                return str_contains($categoryName, 'ناهار') || str_contains($categoryName, 'همکار');
            })->map(fn (Product $product) => ['id' => (int) $product->id, 'name' => $product->name, 'price' => (int) $product->base_price])->values()->all(),
            'menu' => $products->map(fn (Product $product) => [
                'id' => (int) $product->id,
                'cat' => $specialProduct && (int) $specialProduct->id === (int) $product->id ? 'special' : (string) $product->category_id,
                'category_name' => $categoryNames->get((int) $product->category_id),
                'name' => $product->name,
                'desc' => $product->description,
                'price' => (int) $product->base_price,
                'image_url' => $product->image_url,
                'unit' => $product->unit,
                'preparation_time_minutes' => $product->preparation_time_minutes,
                'stock_quantity' => $product->stock_quantity,
                'e' => $this->productEmoji((string) $categoryNames->get((int) $product->category_id, '')),
                'tags' => array_values(array_slice(array_filter((array) $product->dietary_tags, 'is_string'), 0, 2)),
                'options' => $product->options->map(fn ($option) => [
                    'id' => (int) $option->id,
                    'name' => $option->name,
                    'type' => $option->type->value,
                    'price' => (int) $option->price,
                ])->values()->all(),
            ])->values()->all(),
            'loyalty_stamps' => $customer && ! $customer->is_admin
                ? min(10, Order::query()->where('customer_id', $customer->id)->where('payment_status', 'paid')->where('status', 'delivered')->count())
                : 0,
            'reviews' => CustomerFeedback::query()
                ->where('kind', 'praise')->where('status', 'resolved')->whereNotNull('rating')->where('rating', '>=', 4)
                ->latest()->limit(8)->get(['customer_name', 'message', 'rating', 'created_at'])
                ->map(fn (CustomerFeedback $feedback) => [
                    't' => $feedback->message,
                    'n' => $feedback->customer_name ? explode(' ', trim($feedback->customer_name))[0] : 'مهمان خانه گیلاسی',
                    'w' => 'مهمان تأییدشده',
                    'e' => '🍒',
                    'rating' => (int) $feedback->rating,
                ])->values()->all(),
        ];
    }
}
