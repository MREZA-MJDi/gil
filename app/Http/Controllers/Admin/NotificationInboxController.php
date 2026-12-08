<?php
namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class NotificationInboxController extends Controller
{
    private function response(Request $request, array $data = []): JsonResponse
    {
        return response()->json(['unread_count' => $request->user()->unreadNotifications()->count()] + $data)
            ->header('Cache-Control', 'private, no-store');
    }

    public function count(Request $request): JsonResponse
    {
        app(\App\Services\PanelInboxSync::class)->sync($request->user());
        return $this->response($request);
    }

    public function index(Request $request): JsonResponse
    {
        app(\App\Services\PanelInboxSync::class)->sync($request->user());
        $input = $request->validate(['filter' => 'nullable|in:all,unread', 'page' => 'nullable|integer|min:1|max:10000']);
        $query = $request->user()->notifications();
        if (($input['filter'] ?? 'all') === 'unread') $query->whereNull('read_at');
        $page = $query->reorder()->orderByDesc('created_at')->orderByDesc('id')->simplePaginate(15);
        return $this->response($request, [
            'items' => $page->getCollection()->map(fn ($n) => [
                'id' => $n->id, 'title' => $n->data['title'] ?? 'اعلان',
                'body' => $n->data['body'] ?? '', 'page' => $n->data['page'] ?? null,
                'read_at' => $n->read_at?->toISOString(),
                'created_at_label' => $n->created_at->diffForHumans(),
            ])->values(),
            'has_more' => $page->hasMorePages(),
        ]);
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $notification = $request->user()->notifications()->whereKey($id)->firstOrFail();
        $notification->markAsRead();
        return $this->response($request);
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);
        return $this->response($request);
    }
}
