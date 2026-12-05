<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RestaurantTableRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $unique = Rule::unique('restaurant_tables', 'name');
        $table = $this->route('table');
        if ($table) {
            $unique->ignore($table);
        }

        return [
            'name' => [...($table ? ['sometimes'] : []), 'required', 'string', 'max:80', $unique],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
            'shape' => ['sometimes', Rule::in(['round', 'square', 'long'])],
            'seats' => ['sometimes', 'integer', 'between:1,30'],
            'pos_x' => ['sometimes', 'integer', 'between:0,100'],
            'pos_y' => ['sometimes', 'integer', 'between:0,100'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
