<?php

namespace App\Http\Controllers;

use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Models\PostComment;
use App\Models\PostLike;
use App\Models\Report;
use App\Models\UserNotification;
use App\Support\Personalize;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class FeedController extends Controller
{
    // GET /api/feed?page=&mine=1 — public; personalised when a token is present
    public function index(Request $request)
    {
        $query = Post::published()->with(['user', 'company'])->latest('id');

        if ($request->boolean('mine') && ($viewer = $request->user('sanctum'))) {
            $query->where('user_id', $viewer->id);
        }
        if ($companyId = $request->query('company_id')) {
            $query->where('company_id', (int) $companyId);
        }

        $posts = $query->paginate($this->perPage($request, 10, 50));
        Personalize::posts($request, $posts->pluck('id'));

        return $this->paginated($posts, PostResource::class);
    }

    // POST /api/posts (multipart or JSON) { text, image? , as_company? }
    public function store(Request $request)
    {
        $data = $request->validate([
            'text' => 'required|string|max:3000',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:4096',
            'as_company' => 'sometimes|boolean',
        ]);
        $user = $request->user();

        $imageUrl = null;
        if ($request->hasFile('image')) {
            $imageUrl = Storage::disk('public')->url($request->file('image')->store('posts', 'public'));
        }

        // Employers post on behalf of their company by default.
        $companyId = null;
        if ($user->isEmployer() && $request->boolean('as_company', true) && $user->company) {
            $companyId = $user->company->id;
        }

        $post = Post::create([
            'user_id' => $user->id,
            'company_id' => $companyId,
            'text' => $data['text'],
            'image_url' => $imageUrl,
        ]);

        return $this->created(new PostResource($post->load(['user', 'company'])), 'Post published to your feed');
    }

    // DELETE /api/posts/{id} (author or admin)
    public function destroy(Request $request, int $id)
    {
        $post = Post::findOrFail($id);
        $user = $request->user();
        abort_unless($post->user_id === $user->id || $user->isAdmin(), 403);

        if ($post->image_url && str_contains($post->image_url, '/storage/')) {
            Storage::disk('public')->delete(substr($post->image_url, strpos($post->image_url, '/storage/') + 9));
        }
        $post->delete();

        return $this->ok(null, 'Post deleted');
    }

    // POST /api/posts/{id}/like — toggles
    public function like(Request $request, int $id)
    {
        $post = Post::published()->findOrFail($id);
        $user = $request->user();

        $liked = DB::transaction(function () use ($post, $user) {
            $existing = PostLike::where('post_id', $post->id)->where('user_id', $user->id)->first();
            if ($existing) {
                $existing->delete();
                $post->decrement('likes_count');

                return false;
            }
            PostLike::create(['post_id' => $post->id, 'user_id' => $user->id]);
            $post->increment('likes_count');

            return true;
        });

        if ($liked && $post->user_id !== $user->id) {
            UserNotification::notify($post->user_id, "{$user->name} liked your post.", 'like', '/feed');
        }

        return $this->ok(['liked' => $liked, 'likes' => max(0, (int) $post->fresh()->likes_count)]);
    }

    // GET /api/posts/{id}/comments
    public function comments(Request $request, int $id)
    {
        $post = Post::published()->findOrFail($id);
        $comments = PostComment::where('post_id', $post->id)->with('user')->latest('id')->paginate(20);

        return $this->paginated($comments->through(fn ($c) => [
            'id' => $c->id,
            'comment' => $c->comment,
            'name' => $c->user?->name,
            'avatar' => $c->user?->avatar_url,
            'user_id' => $c->user_id,
            'time' => $c->created_at?->diffForHumans(null, true, true),
        ]));
    }

    // POST /api/posts/{id}/comments { comment }
    public function addComment(Request $request, int $id)
    {
        $data = $request->validate(['comment' => 'required|string|max:1000']);
        $post = Post::published()->findOrFail($id);
        $user = $request->user();

        $comment = PostComment::create(['post_id' => $post->id, 'user_id' => $user->id, 'comment' => $data['comment']]);
        $post->increment('comments_count');

        if ($post->user_id !== $user->id) {
            UserNotification::notify($post->user_id, "{$user->name} commented on your post.", 'comment', '/feed');
        }

        return $this->created([
            'id' => $comment->id,
            'comment' => $comment->comment,
            'name' => $user->name,
            'avatar' => $user->avatar_url,
            'user_id' => $user->id,
            'time' => 'now',
            'comments' => (int) $post->fresh()->comments_count,
        ], 'Comment posted');
    }

    // POST /api/posts/{id}/share
    public function share(int $id)
    {
        $post = Post::published()->findOrFail($id);
        $post->increment('shares_count');

        return $this->ok(['shares' => (int) $post->fresh()->shares_count]);
    }

    // POST /api/posts/{id}/report
    public function report(Request $request, int $id)
    {
        $post = Post::findOrFail($id);
        $data = $request->validate(['reason' => 'nullable|string|max:255']);
        Report::firstOrCreate(
            ['reportable_type' => 'post', 'reportable_id' => $post->id, 'user_id' => $request->user()->id, 'status' => 'pending'],
            ['reason' => $data['reason'] ?? 'Reported by a user']
        );

        return $this->ok(null, 'Thanks — our moderators will review this post.');
    }
}
