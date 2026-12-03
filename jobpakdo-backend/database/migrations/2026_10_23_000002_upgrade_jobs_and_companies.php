<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->string('founded', 10)->nullable()->after('hq');
            $table->string('status', 20)->default('active')->after('verified'); // active | suspended
            $table->unsignedInteger('profile_views')->default(0)->after('status');
            $table->unique('user_id');
        });

        Schema::table('jobs', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            $table->string('type', 30)->default('Full-time')->after('location'); // Full-time | Part-time | Internship | Gig | Contract
            $table->string('experience', 50)->nullable()->after('type');
            $table->boolean('remote')->default(false)->after('experience');
            $table->unsignedBigInteger('salary_min')->nullable()->after('salary'); // parsed annual ₹ amount, used for sorting
            $table->boolean('featured')->default(false)->after('remote');
            $table->json('skills')->nullable();
            $table->json('responsibilities')->nullable();
            $table->json('requirements')->nullable();
            $table->json('benefits')->nullable();
            $table->string('status', 20)->default('live'); // live | paused | closed | removed
            $table->string('moderation_status', 20)->default('approved'); // approved | pending | rejected
            $table->unsignedInteger('views')->default(0);
            $table->timestamp('expires_at')->nullable();
            $table->index(['status', 'moderation_status']);
            $table->index('type');
            $table->index('location');
        });

        Schema::table('applications', function (Blueprint $table) {
            $table->text('cover_letter')->nullable()->after('resume_link');
            $table->timestamp('interview_at')->nullable()->after('status');
            $table->text('employer_notes')->nullable()->after('interview_at');
            $table->unique(['job_id', 'user_id']);
            $table->index('status');
        });

        // The original table pointed company_id at users; it now points at companies.
        Schema::dropIfExists('company_follows');
        Schema::create('company_follows', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'company_id']);
        });

        Schema::create('saved_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('job_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'job_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saved_jobs');
        Schema::dropIfExists('company_follows');
        Schema::table('applications', function (Blueprint $table) {
            $table->dropUnique(['job_id', 'user_id']);
            $table->dropIndex(['status']);
            $table->dropColumn(['cover_letter', 'interview_at', 'employer_notes']);
        });
        Schema::table('jobs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('company_id');
            $table->dropIndex(['status', 'moderation_status']);
            $table->dropIndex(['type']);
            $table->dropIndex(['location']);
            $table->dropColumn([
                'type', 'experience', 'salary_min', 'remote', 'featured', 'skills', 'responsibilities',
                'requirements', 'benefits', 'status', 'moderation_status', 'views', 'expires_at',
            ]);
        });
        Schema::table('companies', function (Blueprint $table) {
            $table->dropUnique(['user_id']);
            $table->dropColumn(['founded', 'status', 'profile_views']);
        });
    }
};
