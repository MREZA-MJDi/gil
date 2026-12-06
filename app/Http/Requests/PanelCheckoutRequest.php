<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class PanelCheckoutRequest extends StoreOrderRequest
{
    public function rules(): array
    {
        return [...parent::rules(), 'tender' => ['required', Rule::in(['cash', 'card', 'split'])]];
    }
}
