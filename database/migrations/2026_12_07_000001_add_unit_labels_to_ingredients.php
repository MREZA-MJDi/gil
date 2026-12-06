<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('ingredients', function (Blueprint $table) {
            $table->string('use_unit', 24)->nullable()->after('unit');
            $table->decimal('use_ratio', 14, 3)->default(1)->after('use_unit');
            $table->string('pack_label', 80)->nullable()->after('use_ratio');
        });

        // Monthly consumption report groups movements by type within a date range.
        Schema::table('ingredient_inventory_movements', function (Blueprint $table) {
            $table->index(['movement_type', 'created_at'], 'ingredient_movements_type_created_index');
        });
    }

    public function down(): void
    {
        Schema::table('ingredient_inventory_movements', fn (Blueprint $table) => $table->dropIndex('ingredient_movements_type_created_index'));
        Schema::table('ingredients', fn (Blueprint $table) => $table->dropColumn(['use_unit', 'use_ratio', 'pack_label']));
    }
};
