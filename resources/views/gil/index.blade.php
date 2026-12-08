@extends('gil.layouts.app')
@section('content')
<div data-gil-root data-notification-inbox="{{ url('/admin/api/notification-inbox') }}" data-preview="{{ ($gilPreview ?? false) ? '1' : '0' }}">
    @include('gil.partials.shell')
    @include('gil.partials.toast')
</div>
<script type="application/json" id="gil-data">{!! json_encode($gilData ?? new stdClass(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) !!}</script>
@endsection
