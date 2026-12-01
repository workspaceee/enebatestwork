<?php

use App\Http\Middleware\RequestId;
use App\Support\ApiException;
use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        // API guests get JSON 401 (rendered below), never a redirect to a named login route.
        $middleware->redirectGuestsTo('/login');
        $middleware->trustProxies(at: '*');
        $middleware->prepend(RequestId::class);
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);
        $middleware->throttleApi('api');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn (Request $r) => $r->is('api/*') || $r->expectsJson());
        $exceptions->render(function (Throwable $e, Request $r) {
            if (! $r->is('api/*')) {
                return null;
            }
            if ($e instanceof HttpException && $e->getPrevious() instanceof TokenMismatchException) {
                $e = $e->getPrevious();
            }

            return match (true) {
                $e instanceof ApiException => ApiResponse::error($e->errorCode, $e->getMessage(), $e->status, $e->fields, $e->extra),
                $e instanceof ValidationException => ApiResponse::error('VALIDATION_FAILED', 'Check the highlighted fields.', 422, $e->errors()),
                $e instanceof AuthenticationException => ApiResponse::error('UNAUTHENTICATED', 'Your session has expired. Sign in to continue.', 401),
                $e instanceof TokenMismatchException => ApiResponse::error('CSRF_MISMATCH', 'Your session has expired. Refresh the page and try again.', 419),
                $e instanceof AuthorizationException => ApiResponse::error('NOT_FOUND', 'Not found.', 404),
                $e instanceof ModelNotFoundException, $e instanceof NotFoundHttpException => ApiResponse::error('NOT_FOUND', 'Not found.', 404),
                $e instanceof ThrottleRequestsException => ApiResponse::error('TOO_MANY_REQUESTS', 'Too many attempts. Wait '.($e->getHeaders()['Retry-After'] ?? 60).' seconds and try again.', 429, [], ['retry_after' => (int) ($e->getHeaders()['Retry-After'] ?? 60)])->withHeaders($e->getHeaders()),
                $e instanceof HttpException => ApiResponse::error('HTTP_'.$e->getStatusCode(), $e->getMessage() ?: 'Request failed.', $e->getStatusCode()),
                default => config('app.debug') ? null : ApiResponse::error('SERVER_ERROR', 'Something went wrong on our side. Try again in a moment.', 500),
            };
        });
    })->create();
