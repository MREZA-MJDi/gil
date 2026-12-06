<!doctype html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>گیلاس | مدیریت کافه‌رستوران</title>
    @vite('resources/js/management/main.js')
</head>
<body><div id="management"></div><form id="logout" method="POST" action="{{ route('admin.logout') }}">@csrf</form></body>
</html>
