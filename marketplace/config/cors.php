<?php

/*
 | The SPA and the API share one origin (Laravel serves the SPA build in production, the dev ingress does the same in
 | preview), so the browser never needs CORS. We still answer CORS explicitly instead of the framework default `*`:
 | only origins listed in CORS_ALLOWED_ORIGINS (comma separated, defaults to APP_URL) may call the API cross-origin.
 */
return [
    'paths' => ['api/*'],
    'allowed_methods' => ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', env('APP_URL', '')))))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Accept', 'Content-Type', 'X-Requested-With', 'X-XSRF-TOKEN', 'X-Currency', 'X-Country', 'Idempotency-Key'],
    'exposed_headers' => [],
    'max_age' => 600,
    'supports_credentials' => true,
];
