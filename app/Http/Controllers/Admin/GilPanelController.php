<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\GilPanelDataService;
use Illuminate\Contracts\View\View;

class GilPanelController extends Controller
{
    public function __invoke(GilPanelDataService $panel): View
    {
        return view('gil.index', [
            'gilData' => $panel->payload(),
            'gilPreview' => false,
            'title' => 'گیلاس · پیشخوان مدیریت',
        ]);
    }
}
