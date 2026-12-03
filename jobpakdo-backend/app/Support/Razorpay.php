<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;
use RuntimeException;

/** Minimal Razorpay Orders API client (no SDK needed). Enabled when RAZORPAY_KEY_ID/SECRET are set. */
class Razorpay
{
    public static function enabled(): bool
    {
        return (bool) (config('services.razorpay.key_id') && config('services.razorpay.key_secret'));
    }

    /** Creates an order. $amountRupees is GST-inclusive. Returns the Razorpay order array. */
    public static function createOrder(int $amountRupees, string $receipt, array $notes = []): array
    {
        $res = Http::withBasicAuth(config('services.razorpay.key_id'), config('services.razorpay.key_secret'))
            ->timeout(15)
            ->post('https://api.razorpay.com/v1/orders', [
                'amount' => $amountRupees * 100, // paise
                'currency' => 'INR',
                'receipt' => $receipt,
                'notes' => $notes,
            ]);

        if (! $res->successful()) {
            throw new RuntimeException('Razorpay order failed: '.$res->body());
        }

        return $res->json();
    }

    /** Signature returned to the browser by Checkout after a successful payment. */
    public static function validPaymentSignature(string $orderId, string $paymentId, string $signature): bool
    {
        $secret = (string) config('services.razorpay.key_secret');
        if ($secret === '') {
            return false;
        }

        $expected = hash_hmac('sha256', $orderId.'|'.$paymentId, $secret);

        return hash_equals($expected, $signature);
    }

    /** Signature on webhook calls (X-Razorpay-Signature). */
    public static function validWebhookSignature(string $payload, string $signature): bool
    {
        $secret = (string) config('services.razorpay.webhook_secret');
        if ($secret === '') {
            return false;
        }

        return hash_equals(hash_hmac('sha256', $payload, $secret), $signature);
    }
}
