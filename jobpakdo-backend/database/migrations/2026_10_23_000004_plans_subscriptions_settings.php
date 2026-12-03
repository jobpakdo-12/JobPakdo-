<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 50)->unique();          // free | premium | employer
            $table->string('name');
            $table->string('audience', 20);                // seeker | employer
            $table->unsignedInteger('price_monthly')->default(0); // in rupees
            $table->unsignedInteger('price_yearly')->default(0);
            $table->json('features')->nullable();          // [[label, included], ...]
            $table->unsignedInteger('job_limit')->nullable(); // employer plans: max live jobs (null = unlimited)
            $table->boolean('highlight')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // No payment gateway yet: a user requests a plan, an admin activates it manually.
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_no', 30)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained()->restrictOnDelete();
            $table->string('billing_cycle', 10)->default('monthly'); // monthly | yearly
            $table->unsignedInteger('amount')->default(0);
            $table->string('status', 20)->default('pending'); // pending | active | expired | cancelled
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->text('admin_note')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status']);
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('plans');
    }
};
