<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use InvalidArgumentException;
use MongoDB\BSON\UTCDateTime;
use MongoDB\Driver\BulkWrite;
use MongoDB\Driver\Command;
use MongoDB\Driver\Manager;
use MongoDB\Driver\Query;
use RuntimeException;

class MongoUserActivity
{
    private const COLLECTION = 'user_activities';

    private const CONTACTS_COLLECTION = 'users';

    private Manager $manager;

    private string $database;

    public function __construct()
    {
        if (! extension_loaded('mongodb')) {
            throw new RuntimeException('Enable the MongoDB PHP extension before using the MongoDB activity store.');
        }

        $this->database = (string) config('activity.mongodb_database');
        if (! preg_match('/\A[a-zA-Z0-9_-]{1,63}\z/', $this->database)) {
            throw new InvalidArgumentException('MONGODB_DATABASE must contain only letters, numbers, underscores or hyphens.');
        }

        $this->manager = new Manager((string) config('activity.mongodb_uri'), [
            'serverSelectionTimeoutMS' => 3000,
            'socketTimeoutMS' => 5000,
        ]);
    }

    public static function enabled(): bool
    {
        return config('activity.store') === 'mongodb';
    }

    public function prepare(): void
    {
        $this->manager->executeCommand($this->database, new Command([
            'createIndexes' => self::COLLECTION,
            'indexes' => [
                ['key' => ['created_at' => -1, '_id' => -1], 'name' => 'recent_activity'],
                ['key' => ['user_id' => 1, 'created_at' => -1, '_id' => -1], 'name' => 'activity_by_user'],
                ['key' => ['event' => 1, 'created_at' => -1, '_id' => -1], 'name' => 'activity_by_event'],
            ],
        ]))->toArray();
    }

    public function syncAccount(User $user): void
    {
        $company = $user->isEmployer() ? $user->company()->first(['name', 'size', 'industry']) : null;
        $document = [
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role,
            'city' => $user->city,
            'experience_level' => $user->experience_level,
            'company' => $company?->only(['name', 'size', 'industry']),
            'registered_at' => $user->created_at ? new UTCDateTime($user->created_at) : null,
        ];

        $write = new BulkWrite;
        $write->update(['_id' => (int) $user->id], ['$set' => $document], ['upsert' => true]);
        $this->manager->executeBulkWrite($this->namespace(self::CONTACTS_COLLECTION), $write);
    }

    public function record(int $userId, string $event): void
    {
        $write = new BulkWrite;
        $write->insert(['user_id' => $userId, 'event' => $event, 'created_at' => new UTCDateTime(now())]);
        $this->manager->executeBulkWrite($this->namespace(), $write);
    }

    public function page(array $filters, int $page, int $perPage): LengthAwarePaginator
    {
        $filters = array_intersect_key($filters, ['user_id' => true, 'event' => true]);
        if (isset($filters['user_id'])) {
            $filters['user_id'] = (int) $filters['user_id'];
        }

        $count = $this->manager->executeCommand($this->database, new Command([
            'count' => self::COLLECTION, 'query' => (object) $filters,
        ]))->toArray()[0]->n;
        $records = $this->manager->executeQuery($this->namespace(), new Query($filters, [
            'sort' => ['created_at' => -1, '_id' => -1],
            'skip' => ($page - 1) * $perPage,
            'limit' => $perPage,
        ]))->toArray();

        $users = User::whereIn('id', array_column($records, 'user_id'))->get(['id', 'name', 'role'])->keyBy('id');
        $rows = array_map(fn ($row) => [
            'id' => (string) $row->_id,
            'user_id' => $row->user_id,
            'event' => $row->event,
            'created_at' => $row->created_at->toDateTime()->format(DATE_ATOM),
            'user' => $users->get($row->user_id),
        ], $records);

        return new LengthAwarePaginator($rows, (int) $count, $perPage, $page);
    }

    public function export(int $userId): array
    {
        $cursor = $this->manager->executeQuery($this->namespace(), new Query(['user_id' => $userId], [
            'sort' => ['created_at' => 1, '_id' => 1],
            'projection' => ['event' => 1, 'created_at' => 1],
        ]));

        return array_map(fn ($row) => [
            'event' => $row->event,
            'created_at' => $row->created_at->toDateTime()->format(DATE_ATOM),
        ], $cursor->toArray());
    }

    public function deleteForUser(int $userId): void
    {
        $write = new BulkWrite;
        $write->delete(['user_id' => $userId]);
        $this->manager->executeBulkWrite($this->namespace(), $write);

        $contact = new BulkWrite;
        $contact->delete(['_id' => $userId], ['limit' => 1]);
        $this->manager->executeBulkWrite($this->namespace(self::CONTACTS_COLLECTION), $contact);
    }

    private function namespace(string $collection = self::COLLECTION): string
    {
        return $this->database.'.'.$collection;
    }
}
