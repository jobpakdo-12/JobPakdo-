<?php

namespace App\Http\Controllers;

use App\Models\Blog;
use App\Models\Company;
use App\Models\Job;
use Illuminate\Support\Facades\Cache;

/** GET /sitemap.xml — public pages of the React site, for search engines. */
class SitemapController extends Controller
{
    public function __invoke()
    {
        $xml = Cache::remember('sitemap_xml', 3600, function () {
            $base = rtrim(config('app.frontend_url'), '/');
            $urls = collect(['/', '/jobs', '/companies', '/blog', '/pricing', '/about', '/contact', '/help', '/terms', '/privacy'])
                ->map(fn ($p) => ['loc' => $base.$p, 'lastmod' => null, 'freq' => 'daily']);

            // Only jobs everyone can see (not still in Premium early access).
            Job::visibleTo(null)->latest('id')->limit(40000)->get(['id', 'updated_at'])
                ->each(fn ($j) => $urls->push(['loc' => "{$base}/jobs/{$j->id}", 'lastmod' => $j->updated_at, 'freq' => 'weekly']));
            Company::active()->get(['id', 'updated_at'])
                ->each(fn ($c) => $urls->push(['loc' => "{$base}/companies/{$c->id}", 'lastmod' => $c->updated_at, 'freq' => 'weekly']));
            Blog::where('status', 'published')->get(['slug', 'updated_at'])
                ->each(fn ($b) => $urls->push(['loc' => "{$base}/blog/{$b->slug}", 'lastmod' => $b->updated_at, 'freq' => 'monthly']));

            $out = '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
            foreach ($urls as $u) {
                $out .= '  <url><loc>'.e($u['loc']).'</loc>'.($u['lastmod'] ? '<lastmod>'.$u['lastmod']->toAtomString().'</lastmod>' : '').'<changefreq>'.$u['freq'].'</changefreq></url>'."\n";
            }

            return $out.'</urlset>';
        });

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }
}
