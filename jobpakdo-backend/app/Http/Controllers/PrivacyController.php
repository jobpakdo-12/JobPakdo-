<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\Message;
use App\Models\Post;
use App\Models\User;
use App\Models\UserActivity;
use App\Support\MongoUserActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

/** Self-service data rights (India's DPDP Act): download my data, delete my account. */
class PrivacyController extends Controller
{
    // GET /api/me/export — everything we hold about the signed-in user, as JSON
    public function export(Request $request)
    {
        $u = $request->user()->load(['company', 'resume', 'subscriptions.plan', 'savedJobs:id,title,company']);

        $data = [
            'exported_at' => now()->toIso8601String(),
            'account' => $u->only(['id', 'name', 'email', 'phone', 'role', 'created_at', 'email_verified_at', 'last_login_at']),
            'profile' => $u->only(['headline', 'city', 'experience_level', 'about', 'skills', 'experience', 'education', 'certifications', 'projects', 'languages', 'links']),
            'notification_preferences' => $u->notification_prefs,
            'activity' => UserActivity::where('user_id', $u->id)->oldest('id')->get(['event', 'created_at'])
                ->concat(MongoUserActivity::enabled() ? app(MongoUserActivity::class)->export((int) $u->id) : []),
            'company' => $u->company?->only(['name', 'website', 'industry', 'size', 'hq', 'founded', 'about']),
            'resume' => $u->resume?->only(['file_name', 'visible', 'updated_at']),
            'applications' => Application::where('user_id', $u->id)->with('job:id,title,company')->get()
                ->map(fn ($a) => ['job' => $a->job?->title, 'company' => $a->job?->company, 'status' => $a->status, 'cover_letter' => $a->cover_letter, 'applied_at' => $a->created_at]),
            'saved_jobs' => $u->savedJobs->map->only(['id', 'title', 'company']),
            'posts' => Post::where('user_id', $u->id)->get(['text', 'image_url', 'created_at']),
            'messages_sent' => Message::where('sender_id', $u->id)->get(['conversation_id', 'message', 'created_at']),
            'subscriptions' => $u->subscriptions->map(fn ($s) => ['invoice' => $s->invoice_no, 'plan' => $s->plan?->name, 'amount' => $s->amount, 'status' => $s->status, 'starts_at' => $s->starts_at, 'ends_at' => $s->ends_at]),
        ];

        return response()->json($data, 200, [
            'Content-Disposition' => 'attachment; filename="jobpakdo-my-data.json"',
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    // DELETE /api/me { password } — permanently deletes the account and its files
    public function destroy(Request $request)
    {
        $request->validate(['password' => 'required|string']);
        $user = $request->user();

        if (! Hash::check($request->password, $user->password)) {
            return $this->fail('Your password is incorrect.', 422, ['password' => ['Your password is incorrect.']]);
        }
        if ($user->isAdmin() && User::whereIn('role', User::ADMIN_ROLES)->where('is_active', true)->count() <= 1) {
            return $this->fail('You are the only admin. Add another admin before deleting this account.', 422);
        }

        $files = collect([$user->avatar_url, $user->company?->logo_url, $user->company?->cover_url])
            ->merge(Post::where('user_id', $user->id)->pluck('image_url'))->filter();
        $resumePath = $user->resume?->file_path;

        DB::transaction(function () use ($user) {
            if (MongoUserActivity::enabled()) {
                User::whereKey($user->id)->lockForUpdate()->firstOrFail(['id']);
                app(MongoUserActivity::class)->deleteForUser((int) $user->id);
            }
            $user->tokens()->delete();
            // Conversations reference users without cascading in older schemas; remove them explicitly.
            DB::table('messages')->whereIn('conversation_id', DB::table('conversations')->where('employer_id', $user->id)->orWhere('seeker_id', $user->id)->pluck('id'))->delete();
            DB::table('conversations')->where('employer_id', $user->id)->orWhere('seeker_id', $user->id)->delete();
            $user->company?->delete();
            $user->delete(); // jobs, applications, posts, likes, follows, notifications cascade
        });

        foreach ($files as $url) {
            if (str_contains($url, '/storage/')) {
                Storage::disk('public')->delete(substr($url, strpos($url, '/storage/') + 9));
            }
        }
        if ($resumePath) {
            Storage::disk('local')->delete($resumePath);
        }

        return $this->ok(null, 'Your account and data have been deleted.');
    }
}
