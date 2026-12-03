<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password as PasswordRule;

class AccountController extends Controller
{
    // GET /api/me
    public function show(Request $request)
    {
        return $this->ok(new UserResource($request->user()));
    }

    // PUT /api/me — account details + (for seekers) the full professional profile
    public function update(Request $request)
    {
        $user = $request->user();
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower($request->input('email'))]);
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:120',
            'email' => ['sometimes', 'required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => 'sometimes|nullable|string|max:20',
            'headline' => 'sometimes|nullable|string|max:150',
            'city' => 'sometimes|nullable|string|max:100',
            'experience_level' => 'sometimes|nullable|in:fresher,experienced,freelancer',
            'about' => 'sometimes|nullable|string|max:3000',
            'skills' => 'sometimes|array|max:40',
            'skills.*' => 'string|max:50',
            'experience' => 'sometimes|array|max:20',
            'experience.*.role' => 'required|string|max:120',
            'experience.*.company' => 'required|string|max:120',
            'experience.*.period' => 'nullable|string|max:60',
            'experience.*.desc' => 'nullable|string|max:1000',
            'education' => 'sometimes|array|max:10',
            'education.*.school' => 'required|string|max:150',
            'education.*.degree' => 'nullable|string|max:150',
            'education.*.period' => 'nullable|string|max:60',
            'certifications' => 'sometimes|array|max:20',
            'certifications.*' => 'string|max:150',
            'projects' => 'sometimes|array|max:20',
            'projects.*.title' => 'required|string|max:120',
            'projects.*.desc' => 'nullable|string|max:500',
            'projects.*.url' => 'nullable|url|max:255',
            'languages' => 'sometimes|array|max:10',
            'languages.*' => 'string|max:60',
            'links' => 'sometimes|array|max:10',
            'links.*' => 'url|max:255',
        ]);

        $emailChanged = isset($data['email']) && $data['email'] !== $user->email;
        if ($emailChanged) {
            $user->forceFill(['email_verified_at' => null]);
        }

        $user->fill($data)->save();
        if ($emailChanged) {
            \App\Support\Defer::run(fn () => $user->sendEmailVerificationNotification());
        }

        return $this->ok(new UserResource($user->fresh()), 'Profile updated');
    }

    // PUT /api/me/password
    public function updatePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required|string',
            'password' => ['required', 'string', PasswordRule::min(8)->letters()->numbers(), 'different:current_password'],
        ]);

        $user = $request->user();
        if (! Hash::check($request->current_password, $user->password)) {
            return $this->fail('Your current password is incorrect', 422, ['current_password' => ['Your current password is incorrect']]);
        }

        $user->update(['password' => $request->password]);
        // Sign out every other device.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return $this->ok(null, 'Password updated');
    }

    // PUT /api/me/preferences
    public function updatePreferences(Request $request)
    {
        $prefs = $request->validate([
            'job_alerts' => 'sometimes|boolean',
            'weekly_digest' => 'sometimes|boolean',
            'marketing' => 'sometimes|boolean',
            'new_applications' => 'sometimes|boolean',
            'application_updates' => 'sometimes|boolean',
            'feedback_contact' => 'sometimes|boolean',
        ]);

        $user = $request->user();
        $user->mergeNotificationPreferences($prefs);

        return $this->ok(new UserResource($user->fresh()), 'Preferences saved');
    }

    // POST /api/me/avatar (multipart: avatar)
    public function uploadAvatar(Request $request)
    {
        $request->validate(['avatar' => 'required|image|mimes:jpeg,png,jpg,webp|max:2048']);

        $user = $request->user();
        $this->deletePublicFile($user->avatar_url);
        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar_url' => Storage::disk('public')->url($path)]);

        return $this->ok(['avatar_url' => $user->avatar_url], 'Profile photo updated');
    }

    private function deletePublicFile(?string $url): void
    {
        if ($url && str_contains($url, '/storage/')) {
            Storage::disk('public')->delete(substr($url, strpos($url, '/storage/') + 9));
        }
    }
}
