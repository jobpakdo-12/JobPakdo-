<?php

namespace App\Support;

/**
 * Turns free-text salary strings into an approximate annual rupee figure so jobs can be sorted.
 *   "₹18L – ₹28L" => 1,800,000   "₹25,000/mo" => 300,000   "₹350-₹600/day" => 87,500
 */
class Salary
{
    public static function annualMin(?string $salary): ?int
    {
        if (! $salary) {
            return null;
        }
        $s = strtolower(str_replace([',', ' '], '', $salary));
        if (! preg_match('/(\d+(?:\.\d+)?)(cr|l|lpa|lakh|k)?/', $s, $m)) {
            return null;
        }
        $n = (float) $m[1];
        $n *= match ($m[2] ?? '') {
            'cr' => 10000000,
            'l', 'lpa', 'lakh' => 100000,
            'k' => 1000,
            default => 1,
        };
        if (preg_match('#/(mo|month|pm)#', $s)) {
            $n *= 12;
        } elseif (preg_match('#/(day|d)\b#', $s) || str_contains($s, '/day')) {
            $n *= 250;
        } elseif (preg_match('#/(hr|hour)#', $s)) {
            $n *= 2000;
        }

        return (int) round($n);
    }
}
