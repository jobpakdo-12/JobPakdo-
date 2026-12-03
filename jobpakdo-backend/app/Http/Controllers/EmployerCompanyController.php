<?php

namespace App\Http\Controllers;

use App\Http\Resources\CompanyResource;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class EmployerCompanyController extends Controller
{
    // GET /api/employer/company
    public function show(Request $request)
    {
        $company = $this->company($request);

        return $this->ok(new CompanyResource($company->loadCount(['jobs as open_jobs_count' => fn ($q) => $q->published(), 'followers'])));
    }

    // PUT /api/employer/company
    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'website' => 'nullable|string|max:190',
            'industry' => 'nullable|string|max:100',
            'size' => 'nullable|string|max:20',
            'hq' => 'nullable|string|max:150',
            'founded' => 'nullable|string|max:10',
            'about' => 'nullable|string|max:5000',
        ]);

        $company = $this->company($request);
        $company->update($data);
        // Keep the denormalised company name on job posts in sync.
        $company->jobs()->update(['company' => $company->name]);

        return $this->ok(new CompanyResource($company->loadCount(['jobs as open_jobs_count' => fn ($q) => $q->published(), 'followers'])), 'Company profile saved');
    }

    // POST /api/employer/company/logo (multipart: logo)
    public function uploadLogo(Request $request)
    {
        $request->validate(['logo' => 'required|image|mimes:jpeg,png,jpg,webp|max:2048']);

        return $this->storeImage($request, 'logo', 'logo_url', 'company/logos', 'Logo uploaded successfully');
    }

    // POST /api/employer/company/cover (multipart: cover)
    public function uploadCover(Request $request)
    {
        $request->validate(['cover' => 'required|image|mimes:jpeg,png,jpg,webp|max:4096']);

        return $this->storeImage($request, 'cover', 'cover_url', 'company/covers', 'Cover image uploaded successfully');
    }

    private function storeImage(Request $request, string $field, string $column, string $dir, string $message)
    {
        $company = $this->company($request);
        $old = $company->{$column};
        if ($old && str_contains($old, '/storage/')) {
            Storage::disk('public')->delete(substr($old, strpos($old, '/storage/') + 9));
        }
        $path = $request->file($field)->store($dir, 'public');
        $company->update([$column => Storage::disk('public')->url($path)]);

        return $this->ok([$column => $company->{$column}], $message);
    }

    /** Every employer has exactly one company; create a stub if an older account is missing it. */
    private function company(Request $request): Company
    {
        $user = $request->user();

        return $user->company ?? Company::create(['user_id' => $user->id, 'name' => $user->name]);
    }
}
