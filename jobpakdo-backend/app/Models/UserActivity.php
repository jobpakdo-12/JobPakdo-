<?php

namespace App\Models;

use App\Support\MongoUserActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use MongoDB\Driver\Exception\Exception as MongoDriverException;
use RuntimeException;

class UserActivity extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['user_id', 'event'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function record(User $user, string $event): void
    {
        try {
            if (MongoUserActivity::enabled()) {
                DB::transaction(function () use ($user, $event) {
                    $account = User::whereKey($user->id)->lockForUpdate()->first();
                    if ($account) {
                        $store = app(MongoUserActivity::class);
                        $store->record((int) $account->id, $event);
                        if (in_array($event, ['account.registered', 'profile.updated', 'company.updated'], true)) {
                            $store->syncAccount($account);
                        }
                    }
                });

                return;
            }
            static::create(['user_id' => $user->id, 'event' => $event]);
        } catch (QueryException $exception) {
            // An activity-write failure must not turn an already completed action into an API error.
            report($exception);
        } catch (MongoDriverException|RuntimeException|\InvalidArgumentException $exception) {
            Log::error('The MongoDB activity or account sync failed.', [
                'exception_type' => $exception::class,
                'error_code' => $exception->getCode(),
                'failing_operation' => $exception->getTrace()[0]['function'] ?? null,
                'driver_hint' => preg_match('/failed to parse|invalid uri|invalid namespace|authentication|timed out|server selection|invalid argument|invalid option|expected|must be|not supported/i', $exception->getMessage(), $hint) ? strtolower($hint[0]) : null,
            ]);
        }
    }
}
