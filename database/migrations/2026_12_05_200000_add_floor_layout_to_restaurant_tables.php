<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('restaurant_tables', function (Blueprint $table) {
            $table->unsignedTinyInteger('seats')->default(4);
            $table->string('shape', 8)->default('square');
            $table->unsignedTinyInteger('pos_x')->nullable();
            $table->unsignedTinyInteger('pos_y')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('restaurant_tables', fn (Blueprint $table) =>
            $table->dropColumn(['seats', 'shape', 'pos_x', 'pos_y']));
    }
};
