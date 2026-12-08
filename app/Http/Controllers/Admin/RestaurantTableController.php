<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\RestaurantTable;
use App\Models\RestaurantTableRequest as TableServiceRequest;
use App\Services\AuditLogger;
use App\Services\RestaurantTableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Http\Requests\RestaurantTableRequest;

class RestaurantTableController extends Controller
{
    public function serviceRequests(Request $request): JsonResponse
    {
        $perPage = min(100, max(10, (int) $request->input('per_page', 25)));
        $requests = TableServiceRequest::query()->with('table:id,name')
            ->orderByRaw("CASE status WHEN 'new' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END")
            ->orderByDesc('created_at')->paginate($perPage);
        return response()->json($requests);
    }

    public function updateServiceRequest(Request $request, TableServiceRequest $tableRequest, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'string', 'in:in_progress,completed,rejected']]);
        $before = $tableRequest->only(['status', 'handled_by', 'handled_at']);
        $tableRequest->forceFill(['status' => $data['status'], 'handled_by' => $request->user()->id, 'handled_at' => now()])->save();
        $audit->record('table.service_request_updated', $tableRequest, $before, $tableRequest->only(['status', 'handled_by', 'handled_at']), null, $request->user()->id);
        return response()->json(['data' => $tableRequest->fresh('table')]);
    }

    public function index(Request $request, RestaurantTableService $tables): JsonResponse
    {
        $perPage = min(100, max(10, (int) $request->input('per_page', 25)));

        return response()->json($tables->paginate($perPage));
    }

    public function store(RestaurantTableRequest $request, RestaurantTableService $tables): JsonResponse
    {
        $data = $request->validated();
        unset($data['image']);
        if ($request->hasFile('image')) $data['image_path'] = $request->file('image')->store('tables', 'public');
        $table = $tables->create($data, $request->user()->id);

        return response()->json(['data' => [
            'id' => $table->id, 'name' => $table->name, 'is_active' => $table->is_active,
            'token' => $table->token, 'menu_url' => $table->menuUrl(),
        ]], 201);
    }

    public function update(RestaurantTableRequest $request, RestaurantTable $table, RestaurantTableService $tables): JsonResponse
    {
        $data = $request->validated();
        unset($data['image']);
        if ($request->hasFile('image')) $data['image_path'] = $request->file('image')->store('tables', 'public');
        abort_if($data === [], 422, 'هیچ تغییری ارسال نشده است.');

        return response()->json(['data' => $tables->update($table->id, $data, $request->user()->id)]);
    }

    public function destroy(Request $request, RestaurantTable $table, RestaurantTableService $tables): JsonResponse
    {
        $tables->delete($table->id, $request->user()->id);
        return response()->json(['message' => 'میز حذف شد.']);
    }

    public function saveLayout(Request $request, RestaurantTableService $tables): JsonResponse
    {
        $data = $request->validate([
            'fixtures' => ['sometimes','array:counter,entrance'],
            'fixtures.*.x' => ['required','numeric','between:0,100'],
            'fixtures.*.y' => ['required','numeric','between:0,100'],
            'tables' => ['required', 'array', 'min:1', 'max:100'],
            'tables.*.id' => ['required', 'integer', 'distinct', 'exists:restaurant_tables,id'],
            'tables.*.pos_x' => ['required', 'integer', 'between:0,100'],
            'tables.*.pos_y' => ['required', 'integer', 'between:0,100'],
            'tables.*.seats' => ['required', 'integer', 'between:1,30'],
            'tables.*.shape' => ['required', 'in:round,square,long'],
        ]);

        $saved = \Illuminate\Support\Facades\DB::transaction(function () use ($data,$tables,$request) {
            $saved = $tables->saveLayout($data['tables'], (int) $request->user()->id);
            if (isset($data['fixtures'])) \App\Models\RestaurantSetting::current()->update(['floor_fixtures'=>$data['fixtures']]);
            return $saved;
        });

        return response()->json(['data' => [
            'saved' => count($saved),
            'tables' => collect($saved)->map(fn (RestaurantTable $table) => [
                'id' => $table->id, 'pos_x' => $table->pos_x, 'pos_y' => $table->pos_y,
                'seats' => $table->seats, 'shape' => $table->shape,
            ])->values(),
        ]]);
    }

    public function rotateToken(Request $request, RestaurantTable $table, RestaurantTableService $tables): JsonResponse
    {
        $updated = $tables->rotateToken($table->id, $request->user()->id);
        return response()->json(['data' => [
            'id' => $updated->id, 'name' => $updated->name,
            'token' => $updated->token, 'menu_url' => $updated->menuUrl(),
        ]]);
    }
}
