<?php

namespace App\Http\Controllers;

use App\Http\Resources\CandidateResource;
use App\Models\User;
use Illuminate\Http\Request;

class CandidateController extends Controller
{
    // GET /api/candidates/search?q=&experience=fresher|experienced|freelancer&city= (employer, admin)
    public function index(Request $request)
    {
        $query = User::where('role', 'seeker')
            ->where('is_active', true)
            // Only candidates who opted to be visible to recruiters.
            ->whereHas('resume', fn ($r) => $r->where('visible', true))
            ->with('resume');

        if ($q = trim((string) $request->query('q'))) {
            $like = "%{$q}%";
            $query->where(fn ($w) => $w->where('name', 'like', $like)
                ->orWhere('headline', 'like', $like)
                ->orWhere('skills', 'like', $like)
                ->orWhere('about', 'like', $like));
        }
        if ($level = $request->query('experience')) {
            $query->where('experience_level', $level);
        }
        if ($city = $request->query('city')) {
            $query->where('city', 'like', "%{$city}%");
        }

        // Premium members get enhanced visibility: they are listed first.
        $query->with('activeSubscription')
            ->orderByDesc(\App\Models\Subscription::selectRaw('count(*)')
                ->whereColumn('subscriptions.user_id', 'users.id')
                ->where('status', 'active')
                ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now())))
            ->latest('id');

        return $this->paginated($query->paginate($this->perPage($request, 20)), CandidateResource::class);
    }

    // GET /api/candidates/{id} — public professional profile (signed-in users)
    public function show(Request $request, int $id)
    {
        $candidate = User::where('role', 'seeker')->with('resume')->findOrFail($id);
        $viewer = $request->user();

        if (! $candidate->is_active && ! $viewer->isAdmin()) {
            return $this->fail('This profile is not available', 404);
        }

        return $this->ok(new CandidateResource($candidate));
    }

    // GET /api/candidates/{id}/resume — employers can download visible resumes
    public function resume(Request $request, int $id)
    {
        $candidate = User::where('role', 'seeker')->with('resume')->findOrFail($id);
        $resume = $candidate->resume;
        $viewer = $request->user();

        $allowed = $viewer->isAdmin() || $viewer->id === $candidate->id || ($viewer->isEmployer() && $resume?->visible);
        abort_unless($allowed, 403, 'This resume is private.');

        if (! $resume || ! \Illuminate\Support\Facades\Storage::disk('local')->exists($resume->file_path)) {
            return $this->fail('Resume not found', 404);
        }

        return \Illuminate\Support\Facades\Storage::disk('local')->download($resume->file_path, $resume->file_name);
    }
}
