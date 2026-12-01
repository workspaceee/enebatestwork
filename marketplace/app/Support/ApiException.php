<?php

namespace App\Support;

use RuntimeException;

/** Domain error rendered as {error:{code,message,fields}} with the given HTTP status. */
class ApiException extends RuntimeException
{
    public function __construct(
        public readonly string $errorCode,
        string $message,
        public readonly int $status = 400,
        public readonly array $fields = [],
        public readonly array $extra = [],
    ) {
        parent::__construct($message);
    }
}
