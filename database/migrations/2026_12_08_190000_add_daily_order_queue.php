<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
return new class extends Migration {
 public function up(): void {
  Schema::create('daily_order_sequences', function(Blueprint $table){$table->date('business_date')->primary();$table->unsignedBigInteger('last_number');});
  Schema::table('orders', function(Blueprint $table){$table->date('business_date')->nullable();$table->unsignedBigInteger('daily_number')->nullable();$table->unique(['business_date','daily_number']);});
  DB::table('orders')->select('id','created_at')->orderBy('id')->chunkById(500,function($orders){
   foreach($orders as $order){
    $date=\Illuminate\Support\Carbon::parse($order->created_at)->toDateString();
    DB::transaction(function() use($date,$order){
     DB::table('daily_order_sequences')->insertOrIgnore(['business_date'=>$date,'last_number'=>0]);
     DB::table('daily_order_sequences')->where('business_date',$date)->increment('last_number');
     $number=DB::table('daily_order_sequences')->where('business_date',$date)->value('last_number');
     DB::table('orders')->where('id',$order->id)->update(['business_date'=>$date,'daily_number'=>$number]);
    });
   }
  });
 }
 public function down(): void {
  Schema::table('orders',function(Blueprint $table){$table->dropUnique(['business_date','daily_number']);$table->dropColumn(['business_date','daily_number']);});
  Schema::dropIfExists('daily_order_sequences');
 }
};
