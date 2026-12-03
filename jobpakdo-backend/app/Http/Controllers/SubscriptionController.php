<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\Request;

/**
 * Plans + subscriptions without a payment gateway: a member requests a plan, an admin
 * activates it from Admin → Subscriptions once payment is received offline.
 */
class SubscriptionController extends Controller
{
    // GET /api/plans?audience=seeker|employer
    public function plans(Request $request)
    {
        $plans = Plan::where('is_active', true)
            ->when($request->query('audience'), fn ($q, $a) => $q->where('audience', $a))
            ->orderBy('sort_order')->get();

        return $this->ok($plans->map(fn (Plan $p) => $this->presentPlan($p)));
    }

    // GET /api/subscription — current plan, pending request, history
    public function current(Request $request)
    {
        $user = $request->user();
        $active = $user->activeSubscription()->with('plan')->first();
        $pending = $user->subscriptions()->where('status', 'pending')->where('gateway', 'manual')->with('plan')->latest('id')->first();

        return $this->ok([
            'active' => $active ? $this->presentSub($active) : null,
            'pending' => $pending ? $this->presentSub($pending) : null,
            'invoices' => $user->subscriptions()->with('plan')->where(fn ($q) => $q->where('gateway', 'manual')->orWhereNotNull('paid_at'))->latest('id')->limit(50)->get()->map(fn ($s) => $this->presentSub($s)),
        ]);
    }

    // GET /api/subscription/invoices (kept for backwards compatibility)
    public function invoices(Request $request)
    {
        return $this->ok($request->user()->subscriptions()->with('plan')->latest('id')->get()->map(fn ($s) => $this->presentSub($s)));
    }

    // POST /api/subscription/request { plan, billing_cycle }
    public function requestPlan(Request $request)
    {
        $data = $request->validate([
            'plan' => 'required|string|exists:plans,slug',
            'billing_cycle' => 'sometimes|in:monthly,yearly',
        ]);
        $user = $request->user();
        $plan = Plan::where('slug', $data['plan'])->where('is_active', true)->firstOrFail();

        if ($plan->audience !== ($user->isEmployer() ? 'employer' : 'seeker')) {
            return $this->fail("The {$plan->name} plan is not available for your account type.", 422);
        }
        if ($plan->price_monthly === 0) {
            return $this->fail('You are already on the free plan.', 422);
        }
        if ($user->subscriptions()->where('status', 'pending')->where('gateway', 'manual')->exists()) {
            return $this->fail('You already have a pending plan request. Our team will contact you shortly.', 409);
        }

        $cycle = $data['billing_cycle'] ?? 'monthly';
        $amount = $cycle === 'yearly' ? $plan->price_yearly : $plan->price_monthly;
        $sub = Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'billing_cycle' => $cycle,
            'amount' => $amount,
            'tax_amount' => self::gstPart($amount),
            'status' => 'pending',
        ]);

        User::whereIn('role', User::ADMIN_ROLES)->pluck('id')->each(
            fn ($adminId) => UserNotification::notify($adminId, "{$user->name} requested the {$plan->name} plan ({$cycle}).", 'premium', '/admin/subscriptions')
        );

        return $this->created($this->presentSub($sub->load('plan')), 'Plan request received — our team will contact you to complete activation.');
    }

    // POST /api/subscription/checkout { plan, billing_cycle } — creates a Razorpay order
    public function checkout(Request $request)
    {
        if (! \App\Support\Razorpay::enabled()) {
            return $this->fail('Online payments are not enabled yet. Please use "Request plan" instead.', 422);
        }
        $data = $request->validate(['plan' => 'required|string|exists:plans,slug', 'billing_cycle' => 'sometimes|in:monthly,yearly']);
        $user = $request->user();
        $plan = Plan::where('slug', $data['plan'])->where('is_active', true)->firstOrFail();

        if ($plan->audience !== ($user->isEmployer() ? 'employer' : 'seeker') || $plan->price_monthly === 0) {
            return $this->fail("The {$plan->name} plan is not available for your account type.", 422);
        }

        $cycle = $data['billing_cycle'] ?? 'monthly';
        $amount = $cycle === 'yearly' ? $plan->price_yearly : $plan->price_monthly;
        $sub = Subscription::create([
            'user_id' => $user->id, 'plan_id' => $plan->id, 'billing_cycle' => $cycle,
            'amount' => $amount, 'tax_amount' => self::gstPart($amount), 'status' => 'pending', 'gateway' => 'razorpay',
        ]);

        try {
            $order = \App\Support\Razorpay::createOrder($amount, $sub->invoice_no, ['subscription_id' => (string) $sub->id, 'user_id' => (string) $user->id]);
        } catch (\Throwable $e) {
            report($e);
            $sub->delete();

            return $this->fail('We could not start the payment. Please try again in a moment.', 502);
        }
        $sub->update(['gateway_order_id' => $order['id']]);

        return $this->created([
            'subscription_id' => $sub->id,
            'key_id' => config('services.razorpay.key_id'),
            'order_id' => $order['id'],
            'amount' => $order['amount'],
            'currency' => 'INR',
            'name' => config('app.name'),
            'description' => "{$plan->name} plan ({$cycle})",
            'prefill' => ['name' => $user->name, 'email' => $user->email, 'contact' => $user->phone],
        ]);
    }

    // POST /api/subscription/verify { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    public function verifyPayment(Request $request)
    {
        $data = $request->validate([
            'razorpay_order_id' => 'required|string',
            'razorpay_payment_id' => 'required|string',
            'razorpay_signature' => 'required|string',
        ]);
        $sub = Subscription::where('gateway', 'razorpay')->where('gateway_order_id', $data['razorpay_order_id'])
            ->where('user_id', $request->user()->id)->firstOrFail();

        if (! \App\Support\Razorpay::validPaymentSignature($data['razorpay_order_id'], $data['razorpay_payment_id'], $data['razorpay_signature'])) {
            return $this->fail('Payment verification failed. If money was deducted, contact support with your payment ID.', 422);
        }
        self::markPaid($sub, $data['razorpay_payment_id']);

        $sub->refresh()->load('plan');
        $message = $sub->status === 'active'
            ? "Payment received — your {$sub->plan->name} plan is active!"
            : 'Payment already confirmed.';

        return $this->ok(self::presentSub($sub), $message);
    }

    // POST /api/webhooks/razorpay — backup path if the browser closes before /verify (payment.captured, order.paid)
    public function webhook(Request $request)
    {
        $payload = $request->getContent();
        if (! \App\Support\Razorpay::validWebhookSignature($payload, (string) $request->header('X-Razorpay-Signature'))) {
            return response()->json(['ok' => false], 400);
        }
        $event = json_decode($payload, true);
        $payment = data_get($event, 'payload.payment.entity');
        $orderId = data_get($payment, 'order_id');
        $paymentId = data_get($payment, 'id');
        if (in_array($event['event'] ?? '', ['payment.captured', 'order.paid'], true)
            && is_string($orderId) && $orderId !== '' && is_string($paymentId) && $paymentId !== '') {
            $sub = Subscription::where('gateway', 'razorpay')->where('gateway_order_id', $orderId)->first();
            if ($sub) {
                self::markPaid($sub, $paymentId);
            }
        }

        return response()->json(['ok' => true]);
    }

    // GET /api/subscription/invoices/{id} — invoice details for the printable invoice page
    public function invoice(Request $request, int $id)
    {
        $user = $request->user();
        $sub = Subscription::with(['plan', 'user'])->findOrFail($id);
        abort_unless($user->isAdmin() || $sub->user_id === $user->id, 403);
        $settings = \App\Models\Setting::all_();
        $tax = $sub->tax_amount ?: self::gstPart($sub->amount);

        return $this->ok([
            'invoice_no' => $sub->invoice_no,
            'date' => ($sub->paid_at ?? $sub->starts_at ?? $sub->created_at)->format('j M Y'),
            'status' => ucfirst($sub->status),
            'paid' => in_array($sub->status, ['active', 'expired'], true),
            'payment_ref' => $sub->gateway_payment_id,
            'seller' => [
                'name' => $settings['company_legal_name'] ?: config('app.name'),
                'address' => $settings['company_address'],
                'gstin' => $settings['gstin'],
                'email' => $settings['support_email'],
            ],
            'buyer' => [
                'name' => $sub->user->isEmployer() && $sub->user->company ? $sub->user->company->name : $sub->user->name,
                'email' => $sub->user->email,
                'phone' => $sub->user->phone,
            ],
            'line' => "{$sub->plan->name} plan — ".ucfirst($sub->billing_cycle).($sub->starts_at ? ' ('.$sub->starts_at->format('j M Y').' to '.$sub->ends_at?->format('j M Y').')' : ''),
            'gst_percent' => (int) $settings['gst_percent'],
            'taxable' => $sub->amount - $tax,
            'tax' => $tax,
            'total' => $sub->amount,
        ]);
    }

    /** GST portion of a GST-inclusive price. */
    public static function gstPart(int $amount): int
    {
        $g = (int) \App\Models\Setting::get('gst_percent', 18);

        return $g > 0 ? (int) round($amount * $g / (100 + $g)) : 0;
    }

    /** Idempotently activates a paid subscription and e-mails the receipt. */
    public static function markPaid(Subscription $sub, string $paymentId): void
    {
        \Illuminate\Support\Facades\DB::transaction(function () use ($sub, $paymentId) {
            $sub = Subscription::lockForUpdate()->find($sub->id);
            if (! $sub || $sub->paid_at !== null || $sub->status === 'active') {
                return;
            }
            Subscription::where('user_id', $sub->user_id)->where('status', 'active')->where('id', '!=', $sub->id)->update(['status' => 'cancelled']);
            $sub->forceFill(['gateway_payment_id' => $paymentId, 'paid_at' => now()])->save();
            $sub->activate();
            $sub->load(['plan', 'user']);
            UserNotification::notify($sub->user_id, "Payment received — your {$sub->plan->name} plan is active until {$sub->ends_at->format('M j, Y')}.", 'premium', "/invoice/{$sub->id}");
            $user = $sub->user;
            \App\Support\Defer::run(fn () => $user->notify(new \App\Notifications\PlanActivated($sub)));
        });
    }

    // POST /api/subscription/cancel — cancels the active (or pending) subscription
    public function cancel(Request $request)
    {
        $sub = $request->user()->subscriptions()->whereIn('status', ['active', 'pending'])->latest('id')->first();
        if (! $sub) {
            return $this->fail('You do not have an active subscription.', 404);
        }
        $sub->update(['status' => 'cancelled']);

        return $this->ok($this->presentSub($sub->load('plan')), 'Subscription cancelled');
    }

    public static function presentPlan(Plan $p): array
    {
        return [
            'id' => $p->id,
            'slug' => $p->slug,
            'name' => $p->name,
            'audience' => $p->audience,
            'price_monthly' => $p->price_monthly,
            'price_yearly' => $p->price_yearly,
            'features' => $p->features ?? [],
            'job_limit' => $p->job_limit,
            'highlight' => (bool) $p->highlight,
            'is_active' => (bool) $p->is_active,
        ];
    }

    public static function presentSub(Subscription $s): array
    {
        return [
            'id' => $s->id,
            'invoice_no' => $s->invoice_no,
            'plan' => $s->plan?->name,
            'plan_slug' => $s->plan?->slug,
            'billing_cycle' => $s->billing_cycle,
            'amount' => $s->amount,
            'status' => ucfirst($s->status === 'active' && $s->ends_at && $s->ends_at->isPast() ? 'expired' : $s->status),
            'date' => $s->created_at?->format('M j, Y'),
            'starts_at' => $s->starts_at?->format('M j, Y'),
            'ends_at' => $s->ends_at?->format('M j, Y'),
            'gateway' => $s->gateway,
            'has_invoice' => (bool) $s->starts_at,
        ];
    }
}
