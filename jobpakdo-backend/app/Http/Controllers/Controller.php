<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;

abstract class Controller
{
    /** Standard success envelope: { success, message?, data } */
    protected function ok($data = null, ?string $message = null, int $status = 200): JsonResponse
    {
        $body = ['success' => true];
        if ($message) {
            $body['message'] = $message;
        }
        $body['data'] = $data;

        return response()->json($body, $status);
    }

    protected function created($data = null, ?string $message = null): JsonResponse
    {
        return $this->ok($data, $message, 201);
    }

    protected function fail(string $message, int $status = 400, array $errors = []): JsonResponse
    {
        $body = ['success' => false, 'message' => $message];
        if ($errors) {
            $body['errors'] = $errors;
        }

        return response()->json($body, $status);
    }

    /** Paginated envelope: { success, data: [...], meta: { page, per_page, total, total_pages } } */
    protected function paginated(LengthAwarePaginator $paginator, ?string $resource = null, array $extraMeta = []): JsonResponse
    {
        $items = $resource ? $resource::collection($paginator->getCollection())->resolve() : $paginator->items();

        return response()->json([
            'success' => true,
            'data' => $items,
            'meta' => array_merge([
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'total_pages' => $paginator->lastPage(),
            ], $extraMeta),
        ]);
    }

    protected function perPage($request, int $default = 12, int $max = 50): int
    {
        return max(1, min($max, (int) $request->query('per_page', $default)));
    }
}
