<?php

namespace App\Http\Controllers;

use App\Models\Blog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BlogController extends Controller
{
    // GET /api/blogs?tag=&page= — published only
    public function index(Request $request)
    {
        $blogs = Blog::where('status', 'published')
            ->when($request->query('tag'), fn ($q, $t) => $q->where('tag', $t))
            ->orderByDesc('published_at')->latest('id')
            ->paginate($this->perPage($request, 12));

        return $this->paginated($blogs->through(fn ($b) => $this->present($b, false)));
    }

    // GET /api/blogs/{idOrSlug}
    public function show(string $idOrSlug)
    {
        $blog = Blog::where('status', 'published')
            ->where(fn ($q) => $q->where('slug', $idOrSlug)->orWhere('id', ctype_digit($idOrSlug) ? (int) $idOrSlug : 0))
            ->firstOrFail();

        return $this->ok($this->present($blog, true));
    }

    // GET /api/admin/blogs — every status
    public function adminIndex(Request $request)
    {
        return $this->paginated(Blog::latest('id')->paginate($this->perPage($request, 50, 200))->through(fn ($b) => $this->present($b, true)));
    }

    // POST /api/admin/blogs (multipart if cover_image)
    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['title']);
        $data['author'] ??= $request->user()->name;
        $data['status'] ??= 'published';
        $data['published_at'] = $data['status'] === 'published' ? now() : null;
        $data['read_time'] ??= $this->readTime($data['content']);
        if ($request->hasFile('cover_image')) {
            $data['cover_image'] = Storage::disk('public')->url($request->file('cover_image')->store('blogs', 'public'));
        }

        return $this->created($this->present(Blog::create($data), true), 'Blog created successfully');
    }

    // PUT|POST /api/admin/blogs/{id}
    public function update(Request $request, int $id)
    {
        $blog = Blog::findOrFail($id);
        $data = $this->validated($request, true);

        if (isset($data['title']) && $data['title'] !== $blog->title) {
            $data['slug'] = $this->uniqueSlug($data['title'], $blog->id);
        }
        if (($data['status'] ?? null) === 'published' && ! $blog->published_at) {
            $data['published_at'] = now();
        }
        if (isset($data['content']) && empty($data['read_time'])) {
            $data['read_time'] = $this->readTime($data['content']);
        }
        if ($request->hasFile('cover_image')) {
            $data['cover_image'] = Storage::disk('public')->url($request->file('cover_image')->store('blogs', 'public'));
        } elseif (! $request->filled('cover_image_url')) {
            unset($data['cover_image']);
        }
        $blog->update($data);

        return $this->ok($this->present($blog, true), 'Blog updated successfully');
    }

    // DELETE /api/admin/blogs/{id}
    public function destroy(int $id)
    {
        Blog::findOrFail($id)->delete();

        return $this->ok(null, 'Blog deleted successfully');
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $r = $partial ? 'sometimes|required' : 'required';

        return $request->validate([
            'title' => "$r|string|max:255",
            'content' => "$r|string",
            'excerpt' => 'nullable|string|max:500',
            'author' => 'nullable|string|max:100',
            'tag' => 'nullable|string|max:60',
            'read_time' => 'nullable|string|max:30',
            'status' => 'nullable|in:published,draft',
            'cover_image' => 'nullable|image|max:4096',
            'cover_image_url' => 'nullable|url|max:500',
        ]) + ($request->filled('cover_image_url') ? ['cover_image' => $request->cover_image_url] : []);
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title) ?: 'post';
        $slug = $base;
        $i = 2;
        while (Blog::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }

    private function readTime(string $content): string
    {
        return max(1, (int) ceil(str_word_count(strip_tags($content)) / 200)).' min read';
    }

    private function present(Blog $b, bool $withContent): array
    {
        return array_filter([
            'id' => $b->id,
            'slug' => $b->slug,
            'title' => $b->title,
            'excerpt' => $b->excerpt ?: Str::limit(strip_tags($b->content), 160),
            'content' => $withContent ? $b->content : null,
            'author' => $b->author,
            'tag' => $b->tag ?: 'Career Tips',
            'read' => $b->read_time ?: $this->readTime($b->content),
            'img' => $b->cover_image,
            'status' => ucfirst($b->status),
            'date' => ($b->published_at ?? $b->created_at)?->format('M j, Y'),
        ], fn ($v) => $v !== null);
    }
}
