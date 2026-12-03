<?php

namespace App\Http\Controllers;

use App\Models\UserNotification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    // GET /api/notifications
    public function index(Request $request)
    {
        $user = $request->user();
        $page = UserNotification::where('user_id', $user->id)->latest('id')->paginate($this->perPage($request, 30, 100));

        return $this->paginated(
            $page->through(fn ($n) => [
                'id' => $n->id,
                'type' => $n->type,
                'text' => $n->text,
                'link' => $n->link,
                'time' => $n->created_at?->diffForHumans(),
                'unread' => $n->read_at === null,
            ]),
            null,
            ['unread' => UserNotification::where('user_id', $user->id)->whereNull('read_at')->count()]
        );
    }

    // GET /api/notifications/unread-count
    public function unreadCount(Request $request)
    {
        $userId = $request->user()->id;

        return $this->ok([
            'notifications' => UserNotification::where('user_id', $userId)->whereNull('read_at')->count(),
            'messages' => \App\Models\Message::whereNull('read_at')->where('sender_id', '!=', $userId)
                ->whereHas('conversation', fn ($q) => $q->where('employer_id', $userId)->orWhere('seeker_id', $userId))->count(),
        ]);
    }

    // PATCH /api/notifications/{id}/read
    public function markRead(Request $request, int $id)
    {
        UserNotification::where('user_id', $request->user()->id)->whereKey($id)->update(['read_at' => now()]);

        return $this->ok(null);
    }

    // POST /api/notifications/read-all
    public function markAllRead(Request $request)
    {
        UserNotification::where('user_id', $request->user()->id)->whereNull('read_at')->update(['read_at' => now()]);

        return $this->ok(null, 'All notifications marked as read');
    }
}
