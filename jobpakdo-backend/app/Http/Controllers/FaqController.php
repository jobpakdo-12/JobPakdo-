<?php

namespace App\Http\Controllers;

use App\Models\Faq;
use Illuminate\Http\Request;

class FaqController extends Controller
{
    // GET /api/faqs — published, shaped for the Accordion component ({ q, a })
    public function index()
    {
        return $this->ok(Faq::where('status', 'published')->orderBy('id')->get()->map(fn ($f) => [
            'id' => $f->id, 'q' => $f->question, 'a' => $f->answer,
        ]));
    }

    // GET /api/admin/faqs
    public function adminIndex()
    {
        return $this->ok(Faq::orderBy('id')->get()->map(fn ($f) => $this->present($f)));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'question' => 'required|string|max:255',
            'answer' => 'required|string|max:5000',
            'status' => 'nullable|in:published,draft',
        ]);

        return $this->created($this->present(Faq::create($data)), 'FAQ created successfully');
    }

    public function update(Request $request, int $id)
    {
        $faq = Faq::findOrFail($id);
        $faq->update($request->validate([
            'question' => 'sometimes|required|string|max:255',
            'answer' => 'sometimes|required|string|max:5000',
            'status' => 'nullable|in:published,draft',
        ]));

        return $this->ok($this->present($faq), 'FAQ updated successfully');
    }

    public function destroy(int $id)
    {
        Faq::findOrFail($id)->delete();

        return $this->ok(null, 'FAQ deleted successfully');
    }

    private function present(Faq $f): array
    {
        return ['id' => $f->id, 'question' => $f->question, 'answer' => $f->answer, 'status' => ucfirst($f->status)];
    }
}
