<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\CandidateController;
use App\Http\Controllers\CompanyController;
use App\Http\Controllers\ConversationController;
use App\Http\Controllers\EmployerCompanyController;
use App\Http\Controllers\EmailVerificationController;
use App\Http\Controllers\EmployerDashboardController;
use App\Http\Controllers\FaqController;
use App\Http\Controllers\FeedController;
use App\Http\Controllers\JobController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PrivacyController;
use App\Http\Controllers\PublicController;
use App\Http\Controllers\ResumeController;
use App\Http\Controllers\SavedJobController;
use App\Http\Controllers\SeekerDashboardController;
use App\Http\Controllers\SubscriptionController;
use App\Http\Controllers\UserActivityController;
use App\Http\Controllers\TrafficController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| JobPakdo API  —  every route is prefixed with /api
|--------------------------------------------------------------------------
| Auth: Laravel Sanctum Bearer tokens (Authorization: Bearer <token>).
| Responses: { success: bool, message?: string, data: mixed, meta?: {...} }
| Roles: seeker | employer | admin | super_admin   (enforced with the "role:" middleware)
*/

// ---------- Public ----------
Route::post('/traffic/views', [TrafficController::class, 'store'])->middleware('throttle:240,1');
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

Route::middleware('throttle:forms')->group(function () {
    Route::post('/contact', [PublicController::class, 'contact']);
    Route::post('/newsletter', [PublicController::class, 'newsletter']);
});

Route::get('/stats', [PublicController::class, 'stats']);
Route::get('/settings/public', [PublicController::class, 'settings']);

Route::get('/jobs', [JobController::class, 'index']);
Route::get('/jobs/{id}', [JobController::class, 'show'])->whereNumber('id');
Route::get('/companies', [CompanyController::class, 'index']);
Route::get('/companies/{id}', [CompanyController::class, 'show'])->whereNumber('id');
Route::get('/feed', [FeedController::class, 'index']);
Route::get('/posts/{id}/comments', [FeedController::class, 'comments'])->whereNumber('id');
Route::get('/blogs', [BlogController::class, 'index']);
Route::get('/blogs/{idOrSlug}', [BlogController::class, 'show']);
Route::get('/faqs', [FaqController::class, 'index']);
Route::get('/announcements', [AnnouncementController::class, 'index']);
Route::get('/ads', [AdController::class, 'index']);
Route::post('/ads/{id}/click', [AdController::class, 'click'])->whereNumber('id');
Route::get('/plans', [SubscriptionController::class, 'plans']);
Route::post('/webhooks/razorpay', [SubscriptionController::class, 'webhook'])->middleware('throttle:60,1');
Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->middleware(['signed:relative', 'throttle:12,1'])->whereNumber('id')->name('verification.verify');

// ---------- Any signed-in user ----------
Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('activity:account.signed_out');

    Route::get('/me', [AccountController::class, 'show']);
    Route::put('/me', [AccountController::class, 'update'])->middleware('activity:profile.updated');
    Route::put('/me/password', [AccountController::class, 'updatePassword'])->middleware('activity:password.changed');
    Route::put('/me/preferences', [AccountController::class, 'updatePreferences'])->middleware('activity:preferences.updated');
    Route::post('/me/avatar', [AccountController::class, 'uploadAvatar'])->middleware('activity:profile.avatar_uploaded');
    Route::get('/me/export', [PrivacyController::class, 'export'])->middleware('throttle:5,1');
    Route::delete('/me', [PrivacyController::class, 'destroy'])->middleware('throttle:5,1');
    Route::post('/email/verify-code', [EmailVerificationController::class, 'confirmCode'])->middleware('throttle:10,1');
    Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])->middleware('throttle:3,1')->middleware('activity:email.verification_requested');

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead'])->whereNumber('id');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    Route::post('/posts', [FeedController::class, 'store'])->middleware('verified.email')->middleware('activity:post.created');
    Route::delete('/posts/{id}', [FeedController::class, 'destroy'])->whereNumber('id')->middleware('activity:post.deleted');
    Route::post('/posts/{id}/like', [FeedController::class, 'like'])->whereNumber('id')->middleware('activity:post.reaction_changed');
    Route::post('/posts/{id}/comments', [FeedController::class, 'addComment'])->whereNumber('id')->middleware('verified.email')->middleware('activity:post.commented');
    Route::post('/posts/{id}/share', [FeedController::class, 'share'])->whereNumber('id')->middleware('activity:post.shared');
    Route::post('/posts/{id}/report', [FeedController::class, 'report'])->whereNumber('id')->middleware('activity:post.reported');

    Route::post('/jobs/{id}/report', [JobController::class, 'report'])->whereNumber('id')->middleware('activity:job.reported');
    Route::post('/companies/{id}/follow', [CompanyController::class, 'follow'])->whereNumber('id')->middleware('activity:company.followed');
    Route::delete('/companies/{id}/follow', [CompanyController::class, 'unfollow'])->whereNumber('id')->middleware('activity:company.unfollowed');
    Route::get('/candidates/{id}', [CandidateController::class, 'show'])->whereNumber('id');

    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::post('/conversations', [ConversationController::class, 'store'])->middleware('verified.email');
    Route::get('/conversations/{id}', [ConversationController::class, 'show'])->whereNumber('id');
    Route::post('/conversations/{id}/messages', [ConversationController::class, 'sendMessage'])->whereNumber('id')->middleware('verified.email')->middleware('activity:message.sent');

    Route::get('/subscription', [SubscriptionController::class, 'current']);
    Route::get('/subscription/invoices', [SubscriptionController::class, 'invoices']);
    Route::post('/subscription/request', [SubscriptionController::class, 'requestPlan'])->middleware('activity:plan.requested');
    Route::post('/subscription/cancel', [SubscriptionController::class, 'cancel'])->middleware('activity:plan.cancelled');
    Route::post('/subscription/checkout', [SubscriptionController::class, 'checkout']);
    Route::post('/subscription/verify', [SubscriptionController::class, 'verifyPayment']);
    Route::get('/subscription/invoices/{id}', [SubscriptionController::class, 'invoice'])->whereNumber('id');

    // ---------- Job seekers ----------
    Route::middleware('role:seeker')->group(function () {
        Route::get('/seeker/dashboard', SeekerDashboardController::class);
        Route::get('/seeker/applications', [ApplicationController::class, 'seekerApplications']);
        Route::post('/applications', [ApplicationController::class, 'store'])->middleware('verified.email')->middleware('activity:application.submitted');
        Route::delete('/applications/{id}', [ApplicationController::class, 'withdraw'])->whereNumber('id')->middleware('activity:application.withdrawn');

        Route::get('/saved-jobs', [SavedJobController::class, 'index']);
        Route::post('/jobs/{id}/save', [SavedJobController::class, 'store'])->whereNumber('id')->middleware('activity:job.saved');
        Route::delete('/jobs/{id}/save', [SavedJobController::class, 'destroy'])->whereNumber('id')->middleware('activity:job.unsaved');

        Route::get('/resume', [ResumeController::class, 'index']);
        Route::post('/resume', [ResumeController::class, 'store'])->middleware('activity:resume.uploaded');
        Route::get('/resume/download', [ResumeController::class, 'download'])->middleware('activity:resume.downloaded');
        Route::patch('/resume/visibility', [ResumeController::class, 'toggleVisibility'])->middleware('activity:resume.visibility_changed');
        Route::delete('/resume/{id}', [ResumeController::class, 'destroy'])->whereNumber('id')->middleware('activity:resume.deleted');
    });

    // ---------- Employers ----------
    Route::middleware('role:employer')->group(function () {
        Route::get('/employer/dashboard', EmployerDashboardController::class);
        Route::get('/employer/analytics', EmployerDashboardController::class); // legacy alias

        Route::get('/employer/jobs', [JobController::class, 'employerIndex']);
        Route::post('/jobs', [JobController::class, 'store'])->middleware('verified.email')->middleware('activity:job.created');
        Route::put('/jobs/{id}', [JobController::class, 'update'])->whereNumber('id')->middleware('activity:job.updated');
        Route::patch('/jobs/{id}/status', [JobController::class, 'updateStatus'])->whereNumber('id')->middleware('activity:job.status_changed');
        Route::delete('/jobs/{id}', [JobController::class, 'destroy'])->whereNumber('id')->middleware('activity:job.deleted');

        Route::get('/employer/applications', [ApplicationController::class, 'employerApplications']);
        Route::patch('/employer/applications/{id}/status', [ApplicationController::class, 'updateStatus'])->whereNumber('id')->middleware('activity:application.status_changed');
        Route::get('/employer/applications/{id}/resume', [ApplicationController::class, 'downloadResume'])->whereNumber('id')->middleware('activity:applicant.resume_downloaded');

        Route::get('/employer/company', [EmployerCompanyController::class, 'show']);
        Route::put('/employer/company', [EmployerCompanyController::class, 'update'])->middleware('activity:company.updated');
        Route::post('/employer/company/logo', [EmployerCompanyController::class, 'uploadLogo'])->middleware('activity:company.logo_uploaded');
        Route::post('/employer/company/cover', [EmployerCompanyController::class, 'uploadCover'])->middleware('activity:company.cover_uploaded');
    });

    // ---------- Employers + admins ----------
    Route::middleware('role:employer,admin,super_admin')->group(function () {
        Route::get('/candidates/search', [CandidateController::class, 'index']);
        Route::get('/candidates/{id}/resume', [CandidateController::class, 'resume'])->whereNumber('id')->middleware('activity:candidate.resume_downloaded');
    });

    Route::get('/super-admin/traffic', [TrafficController::class, 'index'])->middleware('role:super_admin');
    Route::get('/super-admin/activity', [UserActivityController::class, 'index'])->middleware('role:super_admin');

    Route::middleware('role:super_admin')->prefix('super-admin/jobs')->group(function () {
        Route::get('/', [AdminController::class, 'jobs']);
        Route::get('/{id}', [JobController::class, 'managementShow'])->whereNumber('id');
        Route::post('/', [JobController::class, 'storeForEmployer'])->middleware('activity:job.created');
        Route::put('/{id}', [JobController::class, 'update'])->whereNumber('id')->middleware('activity:job.updated');
        Route::delete('/{id}', [JobController::class, 'destroy'])->whereNumber('id')->middleware('activity:job.deleted');
    });

    // ---------- Admin ----------
    Route::middleware('role:admin,super_admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminController::class, 'dashboard']);
        Route::get('/analytics', [AdminController::class, 'dashboard']); // legacy alias
        Route::get('/reports', [AdminController::class, 'reports']);

        Route::get('/users', [AdminController::class, 'users']);
        Route::patch('/users/{id}/status', [AdminController::class, 'toggleUserStatus'])->whereNumber('id')->middleware('activity:account.status_changed');

        Route::get('/employers', [AdminController::class, 'employers']);
        Route::patch('/employers/{id}/verify', [AdminController::class, 'verifyEmployer'])->whereNumber('id')->middleware('activity:company.verification_changed');
        Route::patch('/employers/{id}/suspend', [AdminController::class, 'suspendEmployer'])->whereNumber('id')->middleware('activity:company.suspension_changed');

        Route::get('/jobs', [AdminController::class, 'jobs']);
        Route::patch('/jobs/{id}/feature', [AdminController::class, 'featureJob'])->whereNumber('id')->middleware('activity:job.feature_changed');
        Route::patch('/jobs/{id}/remove', [AdminController::class, 'removeJob'])->whereNumber('id')->middleware('activity:job.removed');
        Route::patch('/jobs/{id}/restore', [AdminController::class, 'restoreJob'])->whereNumber('id')->middleware('activity:job.restored');

        Route::get('/moderation', [AdminController::class, 'moderation']);
        Route::patch('/moderation/{id}', [AdminController::class, 'moderate'])->whereNumber('id');
        Route::post('/moderation/bulk-approve', [AdminController::class, 'bulkApprove']);

        Route::get('/subscriptions', [AdminController::class, 'subscriptions']);
        Route::post('/subscriptions', [AdminController::class, 'grantSubscription']);
        Route::patch('/subscriptions/{id}', [AdminController::class, 'updateSubscription'])->whereNumber('id');

        Route::get('/settings', [AdminController::class, 'settings']);
        Route::put('/settings', [AdminController::class, 'updateSettings'])->middleware('activity:settings.updated');

        Route::get('/contacts', [AdminController::class, 'contacts']);
        Route::patch('/contacts/{id}', [AdminController::class, 'updateContact'])->whereNumber('id');

        Route::get('/blogs', [BlogController::class, 'adminIndex']);
        Route::post('/blogs', [BlogController::class, 'store']);
        Route::match(['put', 'post'], '/blogs/{id}', [BlogController::class, 'update'])->whereNumber('id');
        Route::delete('/blogs/{id}', [BlogController::class, 'destroy'])->whereNumber('id');

        Route::get('/faqs', [FaqController::class, 'adminIndex']);
        Route::post('/faqs', [FaqController::class, 'store']);
        Route::put('/faqs/{id}', [FaqController::class, 'update'])->whereNumber('id');
        Route::delete('/faqs/{id}', [FaqController::class, 'destroy'])->whereNumber('id');

        Route::get('/announcements', [AnnouncementController::class, 'adminIndex']);
        Route::post('/announcements', [AnnouncementController::class, 'store']);
        Route::put('/announcements/{id}', [AnnouncementController::class, 'update'])->whereNumber('id');
        Route::delete('/announcements/{id}', [AnnouncementController::class, 'destroy'])->whereNumber('id');

        Route::get('/ads', [AdController::class, 'adminIndex']);
        Route::post('/ads', [AdController::class, 'store']);
        Route::match(['put', 'post'], '/ads/{id}', [AdController::class, 'update'])->whereNumber('id');
        Route::delete('/ads/{id}', [AdController::class, 'destroy'])->whereNumber('id');
    });
});

Route::fallback(fn () => response()->json(['success' => false, 'message' => 'Endpoint not found.'], 404));
