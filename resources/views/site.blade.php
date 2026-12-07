@extends('layouts.app')
@section('content')
<script>
window.GIL_SITE_DATA = @json($site ?? [], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
window.GIL_MEDIA = @json($media ?? [], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
window.GIL_AUTHENTICATED = @json(auth()->check() && ! auth()->user()->is_admin);
window.GIL_AUTH_MODE = @json($authMode ?? null);
window.GIL_RESERVATION_DRAFT = @json(session('reservation_draft') ?? [], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
window.GIL_QR_TABLE = @json($qrTable ?? null, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
window.GIL_ENDPOINTS = { order: @json(route('public.orders.store'), JSON_UNESCAPED_SLASHES), reservation: @json(route('public.reservations.store'), JSON_UNESCAPED_SLASHES), reservationDraft: @json(route('public.reservations.draft'), JSON_UNESCAPED_SLASHES), menu: @json(route('public.menu'), JSON_UNESCAPED_SLASHES), contact: @json(route('public.contact.store'), JSON_UNESCAPED_SLASHES), csrf: @json(csrf_token()), currency: @json($settings->currency_label ?? 'تومان') };
</script>
@include('pages.home')
@include('pages.menu')
@include('pages.specials')
@include('pages.reserve')
@include('pages.table')
@include('pages.about')
@include('pages.auth')
@include('pages.account')
@endsection
