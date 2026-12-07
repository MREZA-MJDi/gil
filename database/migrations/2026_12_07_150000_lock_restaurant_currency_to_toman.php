<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('restaurant_settings')->where('singleton_key', 'main')->update([
            'currency_label' => 'تومان',
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        // Never relabel historical toman amounts as rial during rollback.
    }
};
