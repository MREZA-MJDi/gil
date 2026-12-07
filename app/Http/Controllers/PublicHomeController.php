<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\Product;
use App\Models\RestaurantSetting;
use App\Models\SiteMediaAsset;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicHomeController extends Controller
{
    public function home(): View
    {
        $settings = RestaurantSetting::current();
        $categories = Category::query()->active()->ordered()->withCount([
            'products as available_products_count' => fn ($query) => $query
                ->where('status', ProductStatus::Active->value)
                ->where(fn ($stock) => $stock->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0)),
        ])->get(['id', 'name']);
        $products = Product::query()->onMenu()
            ->where(fn ($stock) => $stock->whereNull('stock_quantity')->orWhere('stock_quantity', '>', 0))
            ->with('category:id,name')
            ->orderBy('sort_order')->orderBy('name')->orderBy('id')
            ->limit(8)->get(['id', 'category_id', 'name', 'description', 'base_price', 'image_path', 'preparation_time_minutes']);

        $site = $this->siteData($settings, $categories, $products);
        $media = $this->media();

        return view('pages.home', compact('settings', 'site', 'categories', 'products', 'media'));
    }

    public function menu(): View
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

        return view('pages.menu', compact('settings', 'site', 'categories', 'products', 'media'));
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

    private function siteData(RestaurantSetting $settings, $categories, $products): array
    {
        $categoryNames = $categories->mapWithKeys(fn (Category $category) => [(int) $category->id => $category->name]);

        return [
            'brand' => [
                'name' => $settings->name,
                'tagline' => '',
                'phone' => $settings->phone,
                'address' => $settings->address,
            ],
            'cats' => $categories->mapWithKeys(fn (Category $category) => [(string) $category->id => $category->name])->all(),
            'menu' => $products->map(fn (Product $product) => [
                'id' => (int) $product->id,
                'cat' => (string) $product->category_id,
                'category_name' => $categoryNames->get((int) $product->category_id),
                'name' => $product->name,
                'desc' => $product->description,
                'price' => (int) $product->base_price,
                'image_url' => $product->image_url,
                'unit' => $product->unit,
                'preparation_time_minutes' => $product->preparation_time_minutes,
            ])->values()->all(),
            'reviews' => [],
        ];
    }
}
