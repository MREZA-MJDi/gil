<?php

namespace App\Http\Controllers;

use App\Enums\FeedbackStatus;
use App\Models\CustomerFeedback;
use App\Services\AuditLogger;
use App\Support\PhoneNumber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

class PublicContactController extends Controller
{
    public function store(Request $request, AuditLogger $audit): JsonResponse|RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'contact' => ['required', 'string', 'max:190'],
            'message' => ['required', 'string', 'min:5', 'max:5000'],
        ]);

        $contact = trim($data['contact']);
        $email = filter_var($contact, FILTER_VALIDATE_EMAIL) ? $contact : null;
        $phone = $email ? null : PhoneNumber::normalize($contact);

        if (! $email && ! PhoneNumber::isValid($phone)) {
            throw ValidationException::withMessages(['contact' => 'شماره موبایل یا ایمیل معتبر وارد کن.']);
        }

        $user = $request->user();
        $feedback = CustomerFeedback::query()->create([
            'customer_id' => $user && ! $user->is_admin ? $user->id : null,
            'customer_name' => trim($data['name']),
            'phone' => $phone ?? ($user && ! $user->is_admin ? $user->phone : null),
            'email' => $email ?? ($user && ! $user->is_admin ? $user->email : null),
            'kind' => 'suggestion',
            'rating' => null,
            'message' => trim($data['message']),
            'status' => FeedbackStatus::New,
        ]);

        $audit->record('feedback.public_contact_created', $feedback, [], [
            'kind' => $feedback->kind,
            'status' => FeedbackStatus::New->value,
        ], null, $user && ! $user->is_admin ? $user->id : null);

        if ($request->expectsJson()) {
            return response()->json(['data' => ['id' => $feedback->id, 'status' => FeedbackStatus::New->value]], 201);
        }

        return back()->with('status', 'پیامت با موفقیت برای مجموعه ثبت شد.');
    }
}
