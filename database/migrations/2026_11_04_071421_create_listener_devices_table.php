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
        Schema::create('listener_devices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('device_name', 100);
            $table->string('pairing_code', 10)->unique();
            $table->string('device_token', 64)->unique();
            $table->string('device_model', 100)->nullable();
            $table->string('android_version', 50)->nullable();
            $table->boolean('is_online')->default(false);
            $table->unsignedTinyInteger('battery_level')->nullable();
            $table->boolean('is_charging')->default(false);
            $table->string('network_type', 20)->nullable();
            $table->smallInteger('signal_dbm')->nullable();
            $table->unsignedInteger('ping_ms')->nullable();
            $table->timestamp('last_heartbeat_at')->nullable();
            $table->json('assigned_qris_codes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->softDeletes();
            $table->timestamps();

            $table->index(['user_id', 'is_online']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('listener_devices');
    }
};
