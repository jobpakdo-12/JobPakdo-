<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $liked = $request->attributes->get('liked_post_ids', []);
        $viewer = $request->user('sanctum');
        $company = $this->relationLoaded('company') ? $this->company : null;
        $user = $this->relationLoaded('user') ? $this->user : null;

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'company_id' => $this->company_id,
            'isCompany' => (bool) $company,
            'name' => $company?->name ?? $user?->name ?? 'JobPakdo member',
            'role' => $company
                ? 'Company · '.($company->industry ?: 'Update')
                : ($user?->headline ?: ucfirst($user?->role === 'employer' ? 'Recruiter' : 'Member')),
            'avatar' => $company?->logo_url ?? $user?->avatar_url,
            'time' => $this->created_at?->diffForHumans(null, true, true),
            'created_at' => $this->created_at?->toIso8601String(),
            'text' => $this->text,
            'image' => $this->image_url,
            'likes' => (int) $this->likes_count,
            'comments' => (int) $this->comments_count,
            'shares' => (int) $this->shares_count,
            'liked' => in_array($this->id, $liked, true),
            'is_mine' => $viewer && $viewer->id === $this->user_id,
            'status' => $this->status,
        ];
    }
}
