<?php

namespace App\Http\Controllers;

use App\Models\UserActivity;
use App\Support\MongoUserActivity;
use Illuminate\Http\Request;

class UserActivityController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'user_id' => 'sometimes|integer|min:1',
            'event' => 'sometimes|string|max:80',
        ]);

        if (MongoUserActivity::enabled()) {
            $page = max(1, min(100000, $request->integer('page', 1)));

            return $this->paginated(app(MongoUserActivity::class)->page($filters, $page, $this->perPage($request, 25, 100)));
        }

        $query = UserActivity::with('user:id,name,role')->latest('id');
        if (isset($filters['user_id'])) {
            $query->where('user_id', $filters['user_id']);
        }
        if (isset($filters['event'])) {
            $query->where('event', $filters['event']);
        }

        return $this->paginated($query->paginate($this->perPage($request, 25, 100)));
    }
}
