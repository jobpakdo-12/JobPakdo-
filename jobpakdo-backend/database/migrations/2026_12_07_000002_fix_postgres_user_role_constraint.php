<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement(<<<'SQL'
            ALTER TABLE users
                DROP CONSTRAINT IF EXISTS users_role_check,
                ADD CONSTRAINT users_role_check CHECK (role IN ('seeker', 'employer', 'admin', 'super_admin'))
            SQL);
    }

    public function down(): void
    {
        // Retain compatibility with existing admin accounts on rollback.
    }
};
