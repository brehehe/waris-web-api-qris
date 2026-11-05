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
        Schema::create('listener_notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('listener_device_id')->constrained('listener_devices')->cascadeOnDelete();
            $table->string('package_name', 150);
            $table->string('bank_name', 50);
            $table->decimal('amount', 12, 2);
            $table->string('sender_info', 150)->nullable();
            $table->text('raw_text');
            $table->foreignUuid('matched_generation_id')->nullable()->constrained('qris_generations')->nullOnDelete();
            $table->string('match_status', 20)->default('unmatched')->index();
            $table->timestamp('captured_at');
            $table->timestamp('created_at')->useCurrent();

            $table->index(['amount', 'match_status', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('listener_notifications');
    }
};
