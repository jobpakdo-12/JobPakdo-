<?php

namespace App\Http\Controllers;

use App\Models\Ad;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AdController extends Controller
{
    // GET /api/ads?placement=home — active ads; counts an impression for each returned ad
    public function index(Request $request)
    {
        $ads = Ad::where('status', 'active')
            ->when($request->query('placement'), fn ($q, $p) => $q->where('placement', $p))
            ->latest('id')->limit(5)->get();

        if ($ads->isNotEmpty()) {
            Ad::whereIn('id', $ads->pluck('id'))->increment('impressions');
        }

        return $this->ok([
            'adsense_enabled' => (bool) Setting::get('adsense_enabled'),
            'ads' => $ads->map(fn ($a) => [
                'id' => $a->id, 'title' => $a->title, 'type' => $a->type,
                'banner_image' => $a->banner_image, 'link_url' => $a->link_url, 'placement' => $a->placement,
            ]),
        ]);
    }

    // POST /api/ads/{id}/click — returns the destination for redirecting
    public function click(int $id)
    {
        $ad = Ad::where('status', 'active')->findOrFail($id);
        $ad->increment('clicks');

        return $this->ok(['link_url' => $ad->link_url]);
    }

    // GET /api/admin/ads
    public function adminIndex()
    {
        $ads = Ad::latest('id')->get();
        $impressions = (int) $ads->sum('impressions');
        $clicks = (int) $ads->sum('clicks');

        return $this->ok([
            'stats' => [
                'impressions' => $impressions,
                'clicks' => $clicks,
                'ctr' => $impressions ? round($clicks / $impressions * 100, 2) : 0,
                'active' => $ads->where('status', 'active')->count(),
            ],
            'ads' => $ads->map(fn ($a) => $this->present($a)),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        if ($request->hasFile('banner')) {
            $data['banner_image'] = Storage::disk('public')->url($request->file('banner')->store('ads', 'public'));
        }

        return $this->created($this->present(Ad::create($data)), 'Ad created successfully');
    }

    public function update(Request $request, int $id)
    {
        $ad = Ad::findOrFail($id);
        $data = $this->validated($request, true);
        if ($request->hasFile('banner')) {
            $data['banner_image'] = Storage::disk('public')->url($request->file('banner')->store('ads', 'public'));
        }
        $ad->update($data);

        return $this->ok($this->present($ad), 'Ad updated successfully');
    }

    public function destroy(int $id)
    {
        Ad::findOrFail($id)->delete();

        return $this->ok(null, 'Ad deleted successfully');
    }

    private function validated(Request $request, bool $partial = false): array
    {
        return $request->validate([
            'title' => ($partial ? 'sometimes|required' : 'required').'|string|max:255',
            'type' => 'nullable|string|max:50',
            'placement' => 'nullable|string|max:50',
            'banner_image' => 'nullable|url|max:500',
            'banner' => 'nullable|image|max:4096',
            'link_url' => 'nullable|url|max:500',
            'status' => 'nullable|in:active,inactive',
        ]);
    }

    private function present(Ad $a): array
    {
        return [
            'id' => $a->id,
            'name' => $a->title,
            'title' => $a->title,
            'type' => $a->type,
            'placement' => $a->placement,
            'banner_image' => $a->banner_image,
            'link_url' => $a->link_url,
            'impressions' => (int) $a->impressions,
            'clicks' => (int) $a->clicks,
            'status' => $a->status === 'active' ? 'Active' : 'Paused',
            'status_key' => $a->status,
        ];
    }
}
