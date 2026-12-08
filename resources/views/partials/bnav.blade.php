<nav class="bnav">
  <a href="{{ route('home') }}#home" data-nav="home"><span>🏠</span>خانه</a>
  <a href="{{ route('home') }}#menu" data-nav="menu"><span>🍽️</span>منو</a>
  <a href="{{ route('home') }}#specials" data-nav="specials"><span>🛍️</span>همکار</a>
  <a href="{{ route('home') }}#reserve" data-nav="reserve"><span>🗓️</span>رزرو</a>
  <a href="{{ route('home') }}#table?t=7" data-nav="table"><span>📱</span>میز</a>
  <a href="{{ auth()->check() ? (auth()->user()->is_admin ? route('admin.dashboard') : route('customer.dashboard')) : route('customer.login') }}" data-nav="{{ auth()->check() ? 'account' : 'auth' }}">@include('partials.customer-icon')<span class="customer-nav-label">{{ auth()->check() ? 'حساب' : 'ورود' }}</span></a>
</nav>
