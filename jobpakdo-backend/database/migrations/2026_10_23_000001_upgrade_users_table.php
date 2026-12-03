<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Allow the "admin" role (previously an enum of seeker|employer only).
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('seeker')->change();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('role');
            $table->string('headline')->nullable()->after('phone');
            $table->string('city')->nullable()->after('headline');
            $table->string('experience_level', 30)->nullable()->after('city'); // fresher | experienced | freelancer
            $table->text('about')->nullable()->after('experience_level');
            $table->string('avatar_url')->nullable()->after('about');
            $table->json('skills')->nullable();
            $table->json('experience')->nullable();
            $table->json('education')->nullable();
            $table->json('certifications')->nullable();
            $table->json('projects')->nullable();
            $table->json('languages')->nullable();
            $table->json('links')->nullable();
            $table->json('notification_prefs')->nullable();
            $table->timestamp('last_login_at')->nullable();
            $table->index(['role', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role', 'is_active']);
            $table->dropColumn([
                'is_active', 'headline', 'city', 'experience_level', 'about', 'avatar_url',
                'skills', 'experience', 'education', 'certifications', 'projects',
                'languages', 'links', 'notification_prefs', 'last_login_at',
            ]);
        });
    }
};
