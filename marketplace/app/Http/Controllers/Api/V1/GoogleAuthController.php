<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

/** Sign in with Google (Laravel Socialite, owner's own OAuth client). Runs in the web (session) middleware group. */
class GoogleAuthController extends Controller
{
    private function configured(): bool
    {
        return config('services.google.client_id') && config('services.google.client_secret');
    }

    private function safeNext(?string $next): string
    {
        return $next && str_starts_with($next, '/') && ! str_starts_with($next, '//') ? $next : '/';
    }

    /** Callback URL: explicit GOOGLE_REDIRECT_URI, otherwise derived from the current host (preview hosts change). */
    private function driver(Request $request)
    {
        $url = config('services.google.redirect') ?: $request->getSchemeAndHttpHost().'/api/v1/auth/google/callback';

        return Socialite::driver('google')->redirectUrl($url);
    }

    public function redirect(Request $request)
    {
        if (! $this->configured()) {
            return redirect('/login?error=google_not_configured');
        }
        $request->session()->put('oauth_next', $this->safeNext($request->query('next')));

        return $this->driver($request)->redirect();
    }

    public function callback(Request $request)
    {
        if (! $this->configured()) {
            return redirect('/login?error=google_not_configured');
        }
        try {
            $g = $this->driver($request)->user();
        } catch (Throwable $e) {
            report($e);

            return redirect('/login?error=google_failed');
        }
        $email = strtolower((string) $g->getEmail());
        if ($email === '') {
            return redirect('/login?error=google_failed');
        }
        $user = User::where('google_id', $g->getId())->first() ?? User::where('email', $email)->first();
        if ($user) {
            $user->google_id ??= $g->getId();
            $user->save();
        } else {
            $user = User::create(['name' => $g->getName() ?: Str::before($email, '@'), 'email' => $email, 'google_id' => $g->getId()]);
        }
        Auth::guard('web')->login($user, true);
        $request->session()->regenerate();

        return redirect($this->safeNext($request->session()->pull('oauth_next')));
    }
}
