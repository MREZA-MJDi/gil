<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void { Schema::table('restaurant_tables',fn(Blueprint $t)=>$t->string('image_path')->nullable()); Schema::table('restaurant_settings',fn(Blueprint $t)=>$t->json('floor_fixtures')->nullable()); }
 public function down(): void { Schema::table('restaurant_tables',fn(Blueprint $t)=>$t->dropColumn('image_path')); Schema::table('restaurant_settings',fn(Blueprint $t)=>$t->dropColumn('floor_fixtures')); }
};
