<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $row = DB::table('restaurant_settings')->where('singleton_key', 'main')->first();
        if (! $row) return;
        $name = 'خانه گیلاسی';
        $old = (string) $row->name;
        $content = json_decode($row->homepage_content ?? '{}', true);
        $updates = ['name' => $name, 'updated_at' => now()];
        if ($old !== '' && $old !== $name) {
            if (is_array($content)) {
                foreach ($content as $key => $value) {
                    if (is_string($value)) $content[$key] = str_replace($old, $name, $value);
                }
                $updates['homepage_content'] = json_encode($content, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            }
            if (is_string($row->receipt_footer)) {
                $updates['receipt_footer'] = str_replace($old, $name, $row->receipt_footer);
            }
        }
        DB::table('restaurant_settings')->where('id', $row->id)->update($updates);
    }

    public function down(): void
    {
        // Previous merchant branding is not known; do not overwrite later edits.
    }
};
