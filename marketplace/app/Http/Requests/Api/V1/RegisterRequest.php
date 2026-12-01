<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:60'],
            'email' => ['required', 'string', 'email:rfc', 'max:120', 'unique:users,email'],
            'password' => ['required', 'string', 'max:72', Password::min(8)->letters()->numbers()],
        ];
    }

    public function messages(): array
    {
        return ['email.unique' => 'An account with this email already exists. Sign in instead.'];
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['email' => strtolower(trim((string) $this->input('email')))]);
    }
}
