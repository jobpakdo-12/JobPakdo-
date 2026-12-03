<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\Request;

/**
 * Direct messages between two members. Columns are named employer_id / seeker_id for historical reasons;
 * they simply hold the two participants.
 */
class ConversationController extends Controller
{
    // GET /api/conversations
    public function index(Request $request)
    {
        $me = $request->user()->id;

        $conversations = Conversation::where(fn ($q) => $q->where('employer_id', $me)->orWhere('seeker_id', $me))
            ->with(['employer.company', 'seeker'])
            ->withCount(['messages as unread_count' => fn ($q) => $q->whereNull('read_at')->where('sender_id', '!=', $me)])
            ->orderByDesc('updated_at')
            ->get();

        $lastMessages = Message::whereIn('id', Message::selectRaw('MAX(id)')->whereIn('conversation_id', $conversations->pluck('id'))->groupBy('conversation_id'))
            ->get()->keyBy('conversation_id');

        return $this->ok($conversations->map(fn ($c) => $this->present($c, $me, $lastMessages[$c->id] ?? null))->values());
    }

    // POST /api/conversations { receiver_id, message? }
    public function store(Request $request)
    {
        $data = $request->validate([
            'receiver_id' => 'required|integer|exists:users,id',
            'message' => 'nullable|string|max:5000',
        ]);
        $me = $request->user();
        $other = User::findOrFail($data['receiver_id']);

        if ($other->id === $me->id) {
            return $this->fail('You cannot message yourself.', 422);
        }
        if (! $other->is_active) {
            return $this->fail('This member is not available.', 422);
        }

        $conversation = Conversation::where(fn ($q) => $q->where('employer_id', $me->id)->where('seeker_id', $other->id))
            ->orWhere(fn ($q) => $q->where('employer_id', $other->id)->where('seeker_id', $me->id))
            ->first();

        if (! $conversation) {
            [$a, $b] = $other->isEmployer() && ! $me->isEmployer() ? [$other->id, $me->id] : [$me->id, $other->id];
            $conversation = Conversation::create(['employer_id' => $a, 'seeker_id' => $b]);
        }

        if (! empty($data['message'])) {
            $this->addMessage($conversation, $me, $data['message']);
        }

        return $this->ok($this->present($conversation->load(['employer.company', 'seeker']), $me->id, null), 'Conversation ready');
    }

    // GET /api/conversations/{id} — messages, marks incoming as read
    public function show(Request $request, int $id)
    {
        $me = $request->user()->id;
        $conversation = $this->participantConversation($id, $me);

        Message::where('conversation_id', $conversation->id)->where('sender_id', '!=', $me)->whereNull('read_at')->update(['read_at' => now()]);

        $messages = Message::where('conversation_id', $conversation->id)->orderBy('id')->limit(500)->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'message' => $m->message,
                'mine' => $m->sender_id === $me,
                'time' => $m->created_at?->format('M j, g:i A'),
            ]);

        return $this->ok([
            'conversation' => $this->present($conversation->load(['employer.company', 'seeker']), $me, null),
            'messages' => $messages,
        ]);
    }

    // POST /api/conversations/{id}/messages { message }
    public function sendMessage(Request $request, int $id)
    {
        $data = $request->validate(['message' => 'required|string|max:5000']);
        $me = $request->user();
        $conversation = $this->participantConversation($id, $me->id);

        $message = $this->addMessage($conversation, $me, $data['message']);

        return $this->created([
            'id' => $message->id,
            'message' => $message->message,
            'mine' => true,
            'time' => $message->created_at?->format('M j, g:i A'),
        ], 'Message sent');
    }

    private function addMessage(Conversation $conversation, User $sender, string $text): Message
    {
        $message = Message::create(['conversation_id' => $conversation->id, 'sender_id' => $sender->id, 'message' => $text]);
        $conversation->touch();

        $recipient = $conversation->employer_id === $sender->id ? $conversation->seeker_id : $conversation->employer_id;
        UserNotification::notify($recipient, "New message from {$sender->name}", 'message', '/messages?c='.$conversation->id);

        return $message;
    }

    private function participantConversation(int $id, int $me): Conversation
    {
        $c = Conversation::findOrFail($id);
        abort_unless(in_array($me, [$c->employer_id, $c->seeker_id], true), 403, 'You are not part of this conversation.');

        return $c;
    }

    private function present(Conversation $c, int $me, ?Message $last): array
    {
        $other = $c->employer_id === $me ? $c->seeker : $c->employer;

        return [
            'id' => $c->id,
            'other' => $other ? [
                'id' => $other->id,
                'name' => $other->isEmployer() && $other->company ? $other->company->name.' · '.$other->name : $other->name,
                'role' => $other->role,
                'headline' => $other->headline,
                'avatar_url' => $other->avatar_url,
            ] : null,
            'last_message' => $last?->message,
            'last_time' => $last?->created_at?->diffForHumans(null, true, true),
            'unread' => (int) ($c->unread_count ?? 0),
        ];
    }
}
