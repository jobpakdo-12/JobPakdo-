<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('event', 80);
            $table->timestamp('created_at');
            $table->index(['user_id', 'id']);
            $table->index(['event', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_activities');
    }
};
