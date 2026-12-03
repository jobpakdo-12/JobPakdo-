<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use Illuminate\Http\Request;

class AnnouncementController extends Controller
{
    // GET /api/announcements — currently live ones (shown as a site banner)
    public function index()
    {
        $items = Announcement::where('status', 'published')
            ->where(fn ($q) => $q->whereNull('publish_at')->orWhere('publish_at', '<=', now()))
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->latest('id')->get();

        return $this->ok($items->map(fn ($a) => $this->present($a)));
    }

    // GET /api/admin/announcements
    public function adminIndex()
    {
        return $this->ok(Announcement::latest('id')->get()->map(fn ($a) => $this->present($a)));
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        return $this->created($this->present(Announcement::create($data)), 'Announcement created successfully');
    }

    public function update(Request $request, int $id)
    {
        $a = Announcement::findOrFail($id);
        $a->update($this->validated($request, true));

        return $this->ok($this->present($a), 'Announcement updated successfully');
    }

    public function destroy(int $id)
    {
        Announcement::findOrFail($id)->delete();

        return $this->ok(null, 'Announcement deleted successfully');
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $r = $partial ? 'sometimes|required' : 'required';

        return $request->validate([
            'title' => "$r|string|max:255",
            'message' => "$r|string|max:2000",
            'status' => 'nullable|in:published,draft',
            'publish_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:publish_at',
        ]);
    }

    private function present(Announcement $a): array
    {
        return [
            'id' => $a->id,
            'title' => $a->title,
            'message' => $a->message,
            'status' => ucfirst($a->status),
            'publish_at' => $a->publish_at ? \Illuminate\Support\Carbon::parse($a->publish_at)->toIso8601String() : null,
            'expires_at' => $a->expires_at ? \Illuminate\Support\Carbon::parse($a->expires_at)->toIso8601String() : null,
        ];
    }
}
