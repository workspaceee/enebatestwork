<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CatalogRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        // Accept both ?platform=steam,gog and ?platform[]=steam
        foreach (['platform', 'region', 'category'] as $k) {
            if (is_string($this->input($k))) {
                $this->merge([$k => array_values(array_filter(explode(',', $this->input($k))))]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:80'],
            'platform' => ['nullable', 'array'],
            'platform.*' => [Rule::in(array_keys(config('marketplace.platforms')))],
            'region' => ['nullable', 'array'],
            'region.*' => [Rule::in(array_keys(config('marketplace.regions')))],
            'category' => ['nullable', 'array'],
            'category.*' => [Rule::in(array_keys(config('marketplace.categories')))],
            'min_price' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'max_price' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'sort' => ['nullable', Rule::in(array_keys(config('marketplace.sorts')))],
            'page' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
        ];
    }
}
