<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

class AuthTest extends ApiTestCase
{
    public function test_seeker_can_register_and_fetch_profile(): void
    {
        $res = $this->postJson('/api/register', [
            'role' => 'seeker', 'name' => 'Asha', 'email' => 'ASHA@example.com', 'password' => 'Secret123', 'city' => 'Pune', 'phone' => '+91 98765-43210',
        ])->assertCreated()->assertJsonPath('data.user.role', 'seeker')->assertJsonPath('data.user.email', 'asha@example.com')->assertJsonPath('data.user.phone', '+919876543210');

        $this->withToken($res->json('data.token'))->getJson('/api/me')->assertOk()->assertJsonPath('data.city', 'Pune');
    }

    public function test_employer_registration_creates_company(): void
    {
        $this->postJson('/api/register', [
            'role' => 'employer', 'name' => 'HR Person', 'email' => 'hr@acme.com', 'password' => 'Secret123', 'company_name' => 'Acme Ltd', 'phone' => '9876543210',
        ])->assertCreated()->assertJsonPath('data.user.company.name', 'Acme Ltd');
    }

    public function test_cannot_self_register_as_admin_and_weak_passwords_rejected(): void
    {
        $this->postJson('/api/register', ['role' => 'admin', 'name' => 'x', 'email' => 'x@x.com', 'password' => 'Secret123'])->assertStatus(422);
        $this->postJson('/api/register', ['role' => 'seeker', 'name' => 'x', 'email' => 'y@x.com', 'password' => '123'])
            ->assertStatus(422)->assertJsonPath('success', false)->assertJsonStructure(['message', 'errors' => ['password']]);
    }

    public function test_registration_requires_phone_and_candidate_city_and_rejects_malformed_fields(): void
    {
        $base = ['role' => 'seeker', 'name' => 'Candidate', 'email' => 'candidate@gmail.com', 'password' => 'Secret123'];
        $this->postJson('/api/register', $base)->assertUnprocessable()->assertJsonValidationErrors(['phone', 'city']);
        $this->postJson('/api/register', array_replace($base, [
            'email' => 'candidate@gmail', 'phone' => '12345', 'city' => '1234',
        ]))->assertUnprocessable()->assertJsonValidationErrors(['email', 'phone', 'city']);

        $this->postJson('/api/register', array_replace($base, [
            'role' => 'employer', 'email' => 'hr@company.example', 'company_name' => 'Example Co',
        ]))->assertUnprocessable()->assertJsonValidationErrors('phone')->assertJsonMissingPath('errors.city');
        $this->postJson('/api/login', ['email' => 'candidate@gmail', 'password' => 'Secret123'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_login_and_suspended_user_blocked(): void
    {
        $u = User::factory()->create(['role' => 'seeker', 'email' => 'a@b.com', 'password' => 'Secret123']);
        $this->postJson('/api/login', ['email' => 'a@b.com', 'password' => 'wrong'])->assertStatus(401);
        $token = $this->postJson('/api/login', ['email' => 'a@b.com', 'password' => 'Secret123'])->assertOk()->json('data.token');

        $u->update(['is_active' => false]);
        $this->withToken($token)->getJson('/api/me')->assertStatus(403);
        $this->postJson('/api/login', ['email' => 'a@b.com', 'password' => 'Secret123'])->assertStatus(403);
    }

    public function test_password_reset_flow(): void
    {
        Notification::fake();
        config(['app.frontend_url' => 'https://jobpakdo.example/']);
        $user = $this->seeker(['email' => 'candidate+reset@example.com', 'password' => 'OriginalPass123']);
        $session = $user->createToken('existing-browser')->plainTextToken;

        $request = $this->postJson('/api/forgot-password', ['email' => strtoupper($user->email)])->assertOk();
        $this->postJson('/api/forgot-password', ['email' => 'unknown@example.com'])->assertOk()->assertExactJson($request->json());
        Notification::assertCount(1);

        $token = Notification::sent($user, ResetPassword::class)->sole()->token;
        $link = Notification::sent($user, ResetPassword::class)->sole()->toMail($user)->actionUrl;
        $this->assertStringStartsWith('https://jobpakdo.example/reset-password#', $link);
        $this->assertNull(parse_url($link, PHP_URL_QUERY));
        parse_str(parse_url($link, PHP_URL_FRAGMENT), $params);
        $this->assertSame(['token' => $token, 'email' => $user->email], $params);

        $reset = ['email' => $user->email, 'token' => $token, 'password' => 'NewPass123'];
        $this->postJson('/api/reset-password', $reset)->assertOk();
        $this->postJson('/api/reset-password', $reset)->assertUnprocessable();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'OriginalPass123'])->assertUnauthorized();
        $this->withToken($session)->getJson('/api/me')->assertUnauthorized();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'NewPass123'])->assertOk();
    }

    public function test_expired_password_reset_link_is_rejected(): void
    {
        $user = $this->seeker(['password' => 'OriginalPass123']);
        $token = Password::createToken($user);
        $this->travel(61)->minutes();

        $this->postJson('/api/reset-password', ['email' => $user->email, 'token' => $token, 'password' => 'NewPass123'])
            ->assertUnprocessable();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'OriginalPass123'])->assertOk();
    }

    public function test_super_admin_password_reset_preserves_minimum_length(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);
        $token = Password::createToken($user);
        $reset = ['email' => $user->email, 'token' => $token, 'password' => 'NewPass123'];
        $this->postJson('/api/reset-password', $reset)->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->postJson('/api/reset-password', array_replace($reset, ['password' => 'LongerNewPass123']))->assertOk();
    }

    public function test_change_password_requires_current(): void
    {
        $u = User::factory()->create(['password' => 'Secret123']);
        $token = $u->createToken('t')->plainTextToken;
        $this->withToken($token)->putJson('/api/me/password', ['current_password' => 'nope', 'password' => 'Another123'])->assertStatus(422);
        $this->withToken($token)->putJson('/api/me/password', ['current_password' => 'Secret123', 'password' => 'Another123'])->assertOk();
    }

    public function test_profile_update(): void
    {
        $this->as($this->seeker())->putJson('/api/me', [
            'headline' => 'Dev', 'skills' => ['PHP', 'React'],
            'experience' => [['role' => 'Dev', 'company' => 'X', 'period' => '2020 — 2022']],
        ])->assertOk()->assertJsonPath('data.skills.1', 'React');
    }
}
