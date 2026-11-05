<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('qris_generations', function (Blueprint $table) {
            $table->string('callback_url', 500)->nullable()->after('qr_image_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('qris_generations', function (Blueprint $table) {
            $table->dropColumn('callback_url');
        });
    }
};
