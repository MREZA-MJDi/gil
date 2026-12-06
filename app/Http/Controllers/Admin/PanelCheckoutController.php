<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\PanelCheckoutRequest;
use App\Services\PanelCheckoutService;
use Illuminate\Http\JsonResponse;

class PanelCheckoutController extends Controller
{
    public function __invoke(PanelCheckoutRequest $request, PanelCheckoutService $service): JsonResponse
    {
        return response()->json(['data' => $service->checkout($request->validated(), $request->user()->id)], 201);
    }
}
