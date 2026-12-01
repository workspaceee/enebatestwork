<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

class ApiResponse
{
    public static function requestId(): string
    {
        return (string) (request()->attributes->get('request_id') ?? '');
    }

    public static function ok(mixed $data, array $meta = [], int $status = 200): JsonResponse
    {
        return response()->json([
            'data' => $data,
            'meta' => array_merge($meta, ['request_id' => self::requestId()]),
        ], $status);
    }

    public static function error(string $code, string $message, int $status, array $fields = [], array $extra = []): JsonResponse
    {
        return response()->json([
            'error' => array_merge(['code' => $code, 'message' => $message, 'fields' => (object) $fields], $extra),
            'meta' => ['request_id' => self::requestId()],
        ], $status);
    }
}
