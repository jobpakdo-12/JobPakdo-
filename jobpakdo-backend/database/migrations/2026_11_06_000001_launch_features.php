<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->string('gateway', 20)->default('manual')->after('status');   // manual | razorpay
            $table->string('gateway_order_id')->nullable()->after('gateway');
            $table->string('gateway_payment_id')->nullable()->after('gateway_order_id');
            $table->unsignedInteger('tax_amount')->default(0)->after('amount');   // GST included in amount
            $table->timestamp('paid_at')->nullable()->after('gateway_payment_id');
            $table->index('gateway_order_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_job_alert_at')->nullable()->after('last_login_at');
        });

        // Accounts that existed before email verification was introduced are treated as verified.
        DB::table('users')->whereNull('email_verified_at')->update(['email_verified_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('last_job_alert_at'));
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropIndex(['gateway_order_id']);
            $table->dropColumn(['gateway', 'gateway_order_id', 'gateway_payment_id', 'tax_amount', 'paid_at']);
        });
    }
};
