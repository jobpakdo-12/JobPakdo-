<?php

use App\Http\Controllers\SitemapController;
use Illuminate\Support\Facades\Route;

// The API lives under /api. This root page just confirms the server is up.
Route::get('/', fn () => response()->json(['name' => config('app.name').' API', 'status' => 'ok']));
Route::get('/sitemap.xml', SitemapController::class);
