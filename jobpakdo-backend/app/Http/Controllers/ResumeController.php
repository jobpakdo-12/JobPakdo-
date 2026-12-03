<?php

namespace App\Http\Controllers;

use App\Models\Resume;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Resumes are stored on the private "local" disk and only served through authenticated download routes. */
class ResumeController extends Controller
{
    // GET /api/resume
    public function index(Request $request)
    {
        $user = $request->user();

        return $this->ok([
            'resume' => $this->present($user->resume),
            'profile_completion' => $user->profileCompletion(),
        ]);
    }

    // POST /api/resume (multipart: resume)
    public function store(Request $request)
    {
        $request->validate(['resume' => 'required|file|mimes:pdf,doc,docx|max:5120']);
        $user = $request->user();
        $file = $request->file('resume');

        $original = Str::limit(preg_replace('/[^\w.\- ]+/', '_', $file->getClientOriginalName()), 150, '');
        $path = $file->storeAs('resumes/'.$user->id, Str::uuid().'.'.$file->getClientOriginalExtension(), 'local');
        if ($path === false) {
            return $this->fail('The resume could not be stored. Please try again.', 503);
        }

        try {
            [$resume, $oldPath] = DB::transaction(function () use ($user, $original, $path) {
                $owner = User::whereKey($user->id)->lockForUpdate()->firstOrFail();
                $resume = $owner->resume()->firstOrNew([], ['visible' => false]);
                $oldPath = $resume->file_path;
                $resume->fill(['file_name' => $original, 'file_path' => $path])->save();

                return [$resume, $oldPath];
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);

            throw $exception;
        }

        if ($oldPath) {
            Storage::disk('local')->delete($oldPath);
        }

        return $this->created(['resume' => $this->present($resume), 'profile_completion' => $user->fresh()->profileCompletion()], 'Resume uploaded successfully');
    }

    // PATCH /api/resume/visibility { visible: bool }
    public function toggleVisibility(Request $request)
    {
        $request->validate(['visible' => 'required|boolean']);
        $resume = $request->user()->resume;
        if (! $resume) {
            return $this->fail('Upload a resume first', 404);
        }
        $resume->update(['visible' => $request->boolean('visible')]);

        return $this->ok(['resume' => $this->present($resume)], $resume->visible ? 'Resume is now visible to recruiters' : 'Resume hidden from recruiters');
    }

    // GET /api/resume/download — the owner downloads their own file
    public function download(Request $request)
    {
        $resume = $request->user()->resume;
        if (! $resume || ! Storage::disk('local')->exists($resume->file_path)) {
            return $this->fail('Resume not found', 404);
        }

        return Storage::disk('local')->download($resume->file_path, $resume->file_name);
    }

    // DELETE /api/resume/{id}
    public function destroy(Request $request, int $id)
    {
        $resume = Resume::where('user_id', $request->user()->id)->findOrFail($id);
        Storage::disk('local')->delete($resume->file_path);
        $resume->delete();

        return $this->ok(['profile_completion' => $request->user()->fresh()->profileCompletion()], 'Resume deleted');
    }

    private function present(?Resume $r): ?array
    {
        return $r ? [
            'id' => $r->id,
            'file_name' => $r->file_name,
            'updated' => $r->updated_at?->diffForHumans(),
            'visible' => (bool) $r->visible,
        ] : null;
    }
}
