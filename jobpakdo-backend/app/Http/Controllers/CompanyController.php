<?php

namespace App\Http\Controllers;

use App\Http\Resources\CompanyResource;
use App\Http\Resources\JobResource;
use App\Http\Resources\PostResource;
use App\Models\Company;
use App\Models\Post;
use App\Support\Personalize;
use App\Support\Viewer;
use Illuminate\Http\Request;

class CompanyController extends Controller
{
    // GET /api/companies?q=&industry=&sort=jobs|recent
    public function index(Request $request)
    {
        $query = Company::active()
            ->withCount(['jobs as open_jobs_count' => fn ($q) => $q->published(), 'followers']);

        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($w) => $w->where('name', 'like', "%{$q}%")->orWhere('industry', 'like', "%{$q}%"));
        }
        if ($industry = $request->query('industry')) {
            $query->where('industry', $industry);
        }

        $request->query('sort') === 'recent'
            ? $query->latest('id')
            : $query->orderByDesc('verified')->orderByDesc('open_jobs_count')->latest('id');

        $companies = $query->paginate($this->perPage($request, 24, 100));
        Personalize::companies($request, $companies->pluck('id'));

        return $this->paginated($companies, CompanyResource::class, [
            'industries' => Company::active()->whereNotNull('industry')->distinct()->orderBy('industry')->pluck('industry'),
        ]);
    }

    // GET /api/companies/{id} — profile, open jobs, recent company posts
    public function show(Request $request, int $id)
    {
        $company = Company::withCount(['jobs as open_jobs_count' => fn ($q) => $q->published(), 'followers'])->findOrFail($id);
        $viewer = Viewer::user();

        if ($company->status !== 'active' && ! ($viewer && ($viewer->isAdmin() || $viewer->id === $company->user_id))) {
            return $this->fail('This company page is not available', 404);
        }
        if (! $viewer || $viewer->id !== $company->user_id) {
            Company::whereKey($company->id)->increment('profile_views');
        }

        $jobs = $company->jobs()->visibleTo($viewer)->with('companyProfile')->orderByDesc('featured')->latest('id')->limit(20)->get();
        $posts = Post::published()->where('company_id', $company->id)->with(['company', 'user'])->latest('id')->limit(10)->get();

        Personalize::companies($request, [$company->id]);
        Personalize::jobs($request, $jobs->pluck('id'));
        Personalize::posts($request, $posts->pluck('id'));

        return $this->ok([
            'company' => new CompanyResource($company),
            'jobs' => JobResource::collection($jobs),
            'posts' => PostResource::collection($posts),
        ]);
    }

    // POST /api/companies/{id}/follow
    public function follow(Request $request, int $id)
    {
        $company = Company::active()->findOrFail($id);
        $user = $request->user();

        if (! $company->followers()->whereKey($user->id)->exists()) {
            $company->followers()->attach($user->id);
            \App\Models\UserNotification::notify($company->user_id, "{$user->name} started following {$company->name}", 'follow', '/employer/company');
        }

        return $this->ok(['following' => true, 'followers' => $company->followers()->count()], "You're now following {$company->name}");
    }

    // DELETE /api/companies/{id}/follow
    public function unfollow(Request $request, int $id)
    {
        $company = Company::findOrFail($id);
        $company->followers()->detach($request->user()->id);

        return $this->ok(['following' => false, 'followers' => $company->followers()->count()], "Unfollowed {$company->name}");
    }
}
