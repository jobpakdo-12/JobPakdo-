<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            $table->string('status', 20)->default('published')->after('shares_count'); // published | removed
        });

        Schema::create('post_likes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['post_id', 'user_id']);
        });

        // Named user_notifications so it never clashes with Laravel's built-in notifications table.
        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 30)->default('job'); // job | like | comment | follow | premium | message | system
            $table->string('text');
            $table->string('link')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'read_at']);
        });

        // Reports raised by users against jobs / posts, plus system flags. Drives the moderation queue.
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->string('reportable_type', 20); // job | post
            $table->unsignedBigInteger('reportable_id');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('reason')->default('Routine review');
            $table->string('status', 20)->default('pending'); // pending | approved | rejected
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['reportable_type', 'reportable_id']);
            $table->index('status');
        });

        Schema::table('messages', function (Blueprint $table) {
            $table->timestamp('read_at')->nullable()->after('message');
        });

        Schema::table('ads', function (Blueprint $table) {
            $table->string('type', 50)->default('Banner')->after('title');
            $table->string('placement', 50)->default('home')->after('link_url');
            $table->unsignedBigInteger('impressions')->default(0)->after('placement');
            $table->unsignedBigInteger('clicks')->default(0)->after('impressions');
        });

        Schema::table('contacts', function (Blueprint $table) {
            $table->string('topic', 30)->nullable()->after('email');
            $table->string('status', 20)->default('new')->after('message'); // new | resolved
        });

        Schema::create('newsletter_subscribers', function (Blueprint $table) {
            $table->id();
            $table->string('email')->unique();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_subscribers');
        Schema::table('contacts', fn (Blueprint $t) => $t->dropColumn(['topic', 'status']));
        Schema::table('ads', fn (Blueprint $t) => $t->dropColumn(['type', 'placement', 'impressions', 'clicks']));
        Schema::table('messages', fn (Blueprint $t) => $t->dropColumn('read_at'));
        Schema::dropIfExists('reports');
        Schema::dropIfExists('user_notifications');
        Schema::dropIfExists('post_likes');
        Schema::table('posts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('company_id');
            $table->dropColumn('status');
        });
    }
};
