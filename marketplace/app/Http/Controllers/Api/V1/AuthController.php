<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Requests\Api\V1\RegisterRequest;
use App\Models\User;
use App\Support\ApiException;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

/** Sanctum SPA auth: cookie session + CSRF (no tokens in localStorage). */
class AuthController extends Controller
{
    public static function present(User $u): array
    {
        return [
            'id' => $u->id, 'name' => $u->name, 'email' => $u->email,
            'preferred_region' => $u->preferred_region, 'has_google' => (bool) $u->google_id,
            'favorite_ids' => $u->favorites()->pluck('products.id'),
            'created_at' => $u->created_at?->toIso8601String(),
        ];
    }

    public function register(RegisterRequest $request)
    {
        $country = strtoupper((string) $request->header('X-Country'));
        $user = User::create($request->validated() + ['preferred_region' => array_key_exists($country, config('marketplace.countries')) ? $country : null]);
        Auth::guard('web')->login($user);
        if ($request->hasSession()) { $request->session()->regenerate(); }

        return ApiResponse::ok(self::present($user), [], 201);
    }

    public function login(LoginRequest $request)
    {
        $cred = $request->only('email', 'password');
        if (! Auth::guard('web')->attempt($cred, (bool) $request->boolean('remember'))) {
            throw new ApiException('INVALID_CREDENTIALS', 'Email or password is incorrect.', 422, ['password' => ['Email or password is incorrect.']]);
        }
        if ($request->hasSession()) { $request->session()->regenerate(); }

        return ApiResponse::ok(self::present($request->user()));
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::ok(['signed_out' => true]);
    }

    /** Public: who is signed in (null for guests). Lets the SPA boot without a 401 in the console. */
    public function session(Request $request)
    {
        $user = $request->user('sanctum');

        return ApiResponse::ok($user ? self::present($user) : null);
    }

    public function me(Request $request)
    {
        return ApiResponse::ok(self::present($request->user()));
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'preferred_region' => ['nullable', Rule::in(array_keys(config('marketplace.countries')))],
            'name' => ['sometimes', 'string', 'min:2', 'max:60'],
        ]);
        $request->user()->update($data);

        return ApiResponse::ok(self::present($request->user()->fresh()));
    }
}
