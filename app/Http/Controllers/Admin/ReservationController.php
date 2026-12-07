<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ReservationStatus;
use App\Http\Controllers\Controller;
use App\Models\Reservation;
use App\Models\RestaurantTable;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ReservationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Reservation::query()->with('table:id,name')->with('creator:id,name')->with('customer:id,name,phone')
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')->toString()))
            ->when($request->filled('from'), fn ($q) => $q->where('starts_at', '>=', Carbon::parse($request->date('from'))->startOfDay()))
            ->when($request->filled('to'), fn ($q) => $q->where('starts_at', '<=', Carbon::parse($request->date('to'))->endOfDay()))
            ->orderBy('starts_at');
        return response()->json($query->paginate(min(100, max(10, (int) $request->input('per_page', 25)))));
    }

    public function store(Request $request, AuditLogger $audit): JsonResponse
    {
        $request->merge([
            'idempotency_key' => trim((string) $request->header('Idempotency-Key', $request->input('idempotency_key'))),
        ]);
        $data = $request->validate([
            'restaurant_table_id' => ['nullable','integer','exists:restaurant_tables,id'],
            'customer_name' => ['required','string','max:150'],
            'phone' => ['required','string','max:30'],
            'email' => ['nullable','email','max:150'],
            'party_size' => ['required','integer','min:1','max:50'],
            'starts_at' => ['required','date','after:now'],
            'duration_minutes' => ['sometimes','integer','min:30','max:360'],
            'notes' => ['nullable','string','max:1000'],
            'idempotency_key' => ['required','string','min:16','max:64','regex:/^[A-Za-z0-9._:-]+$/'],
        ]);

        $startsAt = Carbon::parse($data['starts_at']);
        $duration = (int) ($data['duration_minutes'] ?? 90);
        $endsAt = $startsAt->copy()->addMinutes($duration);
        $idempotencyHash = hash('sha256', json_encode([
            'restaurant_table_id' => isset($data['restaurant_table_id']) ? (int) $data['restaurant_table_id'] : null,
            'customer_name' => trim($data['customer_name']),
            'phone' => trim($data['phone']),
            'email' => isset($data['email']) ? trim($data['email']) : null,
            'party_size' => (int) $data['party_size'],
            'starts_at' => $startsAt->toIso8601String(),
            'duration_minutes' => $duration,
            'notes' => isset($data['notes']) ? trim($data['notes']) : null,
        ], JSON_THROW_ON_ERROR));

        $reservation = DB::transaction(function () use ($data, $startsAt, $endsAt, $duration, $idempotencyHash, $request, $audit) {
            $existing = Reservation::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                if (! hash_equals((string) $existing->idempotency_hash, $idempotencyHash)) {
                    throw ValidationException::withMessages(['idempotency_key' => 'این کلید قبلاً برای رزرو دیگری استفاده شده است.']);
                }
                return $existing->load('table:id,name');
            }

            $table = null;
            if (! empty($data['restaurant_table_id'])) {
                $table = RestaurantTable::query()->whereKey($data['restaurant_table_id'])->lockForUpdate()->first();
                if (! $table || ! $table->is_active) {
                    throw ValidationException::withMessages(['restaurant_table_id' => 'میز انتخاب‌شده فعال نیست.']);
                }

                $conflict = Reservation::query()
                    ->where('restaurant_table_id', $table->id)
                    ->whereIn('status', [ReservationStatus::Pending->value, ReservationStatus::Confirmed->value, ReservationStatus::Arrived->value])
                    ->where('starts_at', '<', $endsAt)
                    ->where('ends_at', '>', $startsAt)
                    ->exists();

                if ($conflict) throw ValidationException::withMessages(['restaurant_table_id' => 'این میز در بازه زمانی انتخاب‌شده رزرو است.']);
            }

            $reservation = Reservation::query()->create([
                ...$data,
                'reference' => 'RSV-'.now()->format('ymd').'-'.Str::upper(Str::random(6)),
                'starts_at' => $startsAt,
                'duration_minutes' => $duration,
                'ends_at' => $endsAt,
                'status' => ReservationStatus::Pending,
                'source' => 'staff',
                'created_by' => $request->user()->id,
                'idempotency_hash' => $idempotencyHash,
            ]);
            $audit->record('reservation.created', $reservation, [], [
                'reference' => $reservation->reference,
                'restaurant_table_id' => $reservation->restaurant_table_id,
                'party_size' => $reservation->party_size,
                'starts_at' => $reservation->starts_at,
                'ends_at' => $reservation->ends_at,
                'status' => $reservation->status->value,
            ], null, $request->user()->id);
            return $reservation->load('table:id,name');
        }, attempts: 3);

        return response()->json(['data' => $reservation], $reservation->wasRecentlyCreated ? 201 : 200);
    }

    public function transition(Request $request, Reservation $reservation, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(ReservationStatus::class)],
            'restaurant_table_id' => ['sometimes', 'nullable', 'integer', 'exists:restaurant_tables,id'],
        ]);

        return DB::transaction(function () use ($data, $reservation, $audit, $request) {
            $locked = Reservation::query()->whereKey($reservation->id)->lockForUpdate()->firstOrFail();
            $from = $locked->status;
            $to = ReservationStatus::from($data['status']);
            $tableId = array_key_exists('restaurant_table_id', $data)
                ? ($data['restaurant_table_id'] === null ? null : (int) $data['restaurant_table_id'])
                : $locked->restaurant_table_id;

            $allowed = match ($from) {
                ReservationStatus::Pending => [ReservationStatus::Confirmed, ReservationStatus::Cancelled],
                ReservationStatus::Confirmed => [ReservationStatus::Arrived, ReservationStatus::Cancelled, ReservationStatus::NoShow],
                ReservationStatus::Arrived => [ReservationStatus::Cancelled],
                ReservationStatus::Cancelled, ReservationStatus::NoShow => [],
            };
            if (! in_array($to, $allowed, true)) {
                throw ValidationException::withMessages(['status' => 'تغییر وضعیت رزرو از این مرحله مجاز نیست.']);
            }

            if ($to === ReservationStatus::Confirmed && in_array($locked->source, ['public', 'website'], true) && ! $tableId) {
                throw ValidationException::withMessages(['restaurant_table_id' => 'برای تأیید درخواست مشتری ابتدا یک میز فعال تخصیص بده.']);
            }

            if ($tableId) {
                $table = RestaurantTable::query()->whereKey($tableId)->lockForUpdate()->first();
                if (! $table || ! $table->is_active) {
                    throw ValidationException::withMessages(['restaurant_table_id' => 'میز انتخاب‌شده فعال نیست.']);
                }

                $startsAt = $locked->starts_at;
                $endsAt = $locked->ends_at ?: $startsAt->copy()->addMinutes((int) $locked->duration_minutes);
                $conflict = Reservation::query()
                    ->where('id', '!=', $locked->id)
                    ->where('restaurant_table_id', $table->id)
                    ->whereIn('status', [
                        ReservationStatus::Pending->value,
                        ReservationStatus::Confirmed->value,
                        ReservationStatus::Arrived->value,
                    ])
                    ->where('starts_at', '<', $endsAt)
                    ->where('ends_at', '>', $startsAt)
                    ->exists();

                if ($conflict) {
                    throw ValidationException::withMessages(['restaurant_table_id' => 'این میز در بازه زمانی رزرو دیگری قرار دارد.']);
                }
            }

            $old = [
                'status' => $from->value,
                'restaurant_table_id' => $locked->restaurant_table_id,
            ];
            $locked->forceFill([
                'status' => $to,
                'restaurant_table_id' => $tableId,
            ])->save();

            $audit->record('reservation.status_changed', $locked, $old, [
                'status' => $to->value,
                'restaurant_table_id' => $locked->restaurant_table_id,
            ], null, $request->user()->id);

            return response()->json(['data' => $locked->load('table:id,name')]);
        }, attempts: 3);
    }

    public function update(Request $request, Reservation $reservation, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'restaurant_table_id' => ['sometimes', 'nullable', 'integer', 'exists:restaurant_tables,id'],
            'customer_name' => ['sometimes', 'required', 'string', 'max:150'],
            'phone' => ['sometimes', 'required', 'string', 'max:30'],
            'email' => ['sometimes', 'nullable', 'email', 'max:150'],
            'party_size' => ['sometimes', 'required', 'integer', 'min:1', 'max:50'],
            'starts_at' => ['sometimes', 'required', 'date'],
            'duration_minutes' => ['sometimes', 'required', 'integer', 'min:30', 'max:360'],
            'purpose' => ['sometimes', 'required', Rule::in(['table', 'birthday', 'consultation', 'private_event', 'catering'])],
            'occasion_name' => ['sometimes', 'nullable', 'string', 'max:150'],
            'estimated_budget' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:1000000000000'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);

        if ($data === []) {
            throw ValidationException::withMessages(['reservation' => 'هیچ تغییری ارسال نشده است.']);
        }

        $updated = DB::transaction(function () use ($data, $reservation, $audit, $request) {
            $locked = Reservation::query()->whereKey($reservation->id)->lockForUpdate()->firstOrFail();

            if (in_array($locked->status, [ReservationStatus::Cancelled, ReservationStatus::NoShow], true)) {
                throw ValidationException::withMessages(['reservation' => 'رزرو لغوشده یا عدم مراجعه قابل ویرایش نیست.']);
            }

            $tableId = array_key_exists('restaurant_table_id', $data)
                ? ($data['restaurant_table_id'] === null ? null : (int) $data['restaurant_table_id'])
                : $locked->restaurant_table_id;
            $startsAt = isset($data['starts_at']) ? Carbon::parse($data['starts_at']) : $locked->starts_at;
            $duration = (int) ($data['duration_minutes'] ?? $locked->duration_minutes ?? 90);
            $endsAt = $startsAt->copy()->addMinutes($duration);

            if ($tableId) {
                $table = RestaurantTable::query()->whereKey($tableId)->lockForUpdate()->first();
                if (! $table || ! $table->is_active) {
                    throw ValidationException::withMessages(['restaurant_table_id' => 'میز انتخاب‌شده فعال نیست.']);
                }

                $conflict = Reservation::query()
                    ->where('id', '!=', $locked->id)
                    ->where('restaurant_table_id', $tableId)
                    ->whereIn('status', [
                        ReservationStatus::Pending->value,
                        ReservationStatus::Confirmed->value,
                        ReservationStatus::Arrived->value,
                    ])
                    ->where('starts_at', '<', $endsAt)
                    ->where('ends_at', '>', $startsAt)
                    ->exists();

                if ($conflict) {
                    throw ValidationException::withMessages(['restaurant_table_id' => 'این میز در بازه زمانی رزرو دیگری قرار دارد.']);
                }
            }

            $before = $locked->only([
                'restaurant_table_id', 'customer_name', 'phone', 'email', 'party_size',
                'starts_at', 'duration_minutes', 'ends_at', 'purpose', 'occasion_name',
                'estimated_budget', 'notes',
            ]);

            $locked->fill([
                ...$data,
                'restaurant_table_id' => $tableId,
                'customer_name' => isset($data['customer_name']) ? trim($data['customer_name']) : $locked->customer_name,
                'phone' => isset($data['phone']) ? trim($data['phone']) : $locked->phone,
                'starts_at' => $startsAt,
                'duration_minutes' => $duration,
                'ends_at' => $endsAt,
                'purpose' => $data['purpose'] ?? $locked->purpose ?? 'table',
            ])->save();

            $audit->record('reservation.updated', $locked, $before, $locked->only(array_keys($before)), null, $request->user()->id);

            return $locked->fresh()->load('table:id,name');
        }, attempts: 3);

        return response()->json(['data' => $updated]);
    }

    public function destroy(Request $request, Reservation $reservation, AuditLogger $audit): JsonResponse
    {
        if (! str_starts_with((string) $reservation->reference, 'DEMO-RSV-')) {
            throw ValidationException::withMessages(['reservation' => 'حذف مستقیم فقط برای رزروهای نمونه مجاز است؛ رزرو واقعی را از مسیر لغو مدیریت کن.']);
        }

        $audit->record('reservation.demo_deleted', $reservation, $reservation->only([
            'reference', 'customer_name', 'phone', 'starts_at', 'status',
        ]), [], 'حذف رزرو نمونه', $request->user()->id);

        $reservation->delete();

        return response()->json(['message' => 'رزرو نمونه حذف شد.']);
    }

}
