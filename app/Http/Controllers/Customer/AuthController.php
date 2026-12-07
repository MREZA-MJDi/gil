<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\RestaurantSetting;
use App\Models\SiteMediaAsset;
use App\Models\User;
use App\Support\PhoneNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class AuthController extends Controller
{
    public function login(): View { return view('site', $this->viewData() + ['initialPage' => 'auth', 'authMode' => 'login']); }
    public function register(): View { return view('site', $this->viewData() + ['initialPage' => 'auth', 'authMode' => 'register']); }

    private function viewData(): array
    {
        $media = SiteMediaAsset::query()->get()->mapWithKeys(fn (SiteMediaAsset $asset) => [
            $asset->slot => ['url' => $asset->url, 'alt_text' => $asset->alt_text],
        ])->all();

        $settings = RestaurantSetting::current();

        return ['settings' => $settings, 'media' => $media, 'site' => ['brand' => ['name' => $settings->name, 'currency_label' => $settings->currency_label]]];
    }

    public function store(Request $request): RedirectResponse
    {
        $request->merge(['phone' => PhoneNumber::normalize((string) $request->input('phone'))]);
        $credentials = $request->validate([
            'phone' => ['required', 'string', 'regex:/^\+[1-9][0-9]{7,14}$/'],
            'password' => ['required', 'string', 'max:200'],
            'remember' => ['sometimes', 'boolean'],
        ], ['phone.required' => 'شماره موبایل را وارد کن.', 'phone.regex' => 'شماره موبایل معتبر وارد کن.']);

        // The public profile icon opens one neutral sign-in form for both account types.
        // Admin access still requires the server-configured phone and the stored password hash.
        $adminPhone = PhoneNumber::normalize((string) config('admin.phone'));

        if ($adminPhone !== null && hash_equals($adminPhone, $credentials['phone'])) {
            $admin = User::query()
                ->where('phone', $adminPhone)
                ->where('is_admin', true)
                ->first();

            if ($admin && Hash::check($credentials['password'], (string) $admin->password)) {
                Auth::guard('web')->login($admin, $request->boolean('remember'));
                $request->session()->regenerate();

                return redirect()->intended(route('admin.dashboard'));
            }
        }

        if (! Auth::guard('web')->attempt([
            'phone' => $credentials['phone'],
            'password' => $credentials['password'],
            'is_admin' => false,
        ], $request->boolean('remember'))) {
            throw ValidationException::withMessages(['phone' => 'شماره موبایل یا رمز عبور صحیح نیست.']);
        }

        $request->session()->regenerate();

        return redirect()->intended(route('customer.dashboard'));
    }

    public function registerStore(Request $request): RedirectResponse
    {
        $request->merge(['phone' => PhoneNumber::normalize((string) $request->input('phone'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'regex:/^\+[1-9][0-9]{7,14}$/', Rule::unique('users', 'phone')],
            'email' => ['nullable', 'email', 'max:190', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:14', 'max:200', 'confirmed'],
        ], [
            'phone.regex' => 'شماره موبایل را به‌درستی وارد کن.',
            'phone.unique' => 'با این شماره موبایل قبلاً حساب ساخته شده است؛ وارد حساب خودت شو.',
            'email.unique' => 'این ایمیل قبلاً استفاده شده است.',
            'password.min' => 'رمز عبور باید حداقل ۱۴ نویسه باشد.',
            'password.confirmed' => 'تکرار رمز عبور مطابقت ندارد.',
        ]);

        $user = User::query()->create([
            'name' => trim($data['name']),
            'phone' => $data['phone'],
            'email' => filled($data['email'] ?? null) ? trim($data['email']) : null,
            'password' => $data['password'],
            'is_admin' => false,
        ]);

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return redirect()->intended(route('customer.dashboard'));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('customer.login');
    }
}
