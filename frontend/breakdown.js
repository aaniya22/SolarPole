/**
 * Rows for the "How was this calculated?" breakdown.
 */
"use strict";

// The headline blends three annual estimates, so each month is scaled by the
// same factor. Rounding leftovers go to the last month to keep the sum exact.
function reconcileMonths(months, annualKwh) {
    const rawTotal = months.reduce((sum, month) => sum + month.rawKwh, 0);
    const adjustment = rawTotal > 0 ? annualKwh / rawTotal : 0;
    let remaining = Math.round(annualKwh);
    return months.map((month, index) => {
        const kwh = index === months.length - 1 ? remaining : Math.round(month.rawKwh * adjustment);
        remaining -= kwh;
        return { ...month, adjustment, kwh };
    });
}

// Year 0 is the upfront cost, so it is not discounted.
function npvFromCashflow(cashflow, discountRate) {
    return cashflow.reduce((total, row) => total + row.net / Math.pow(1 + discountRate, row.year), 0);
}

if (typeof window !== "undefined") {
    window.SolarPoleBreakdown = { reconcileMonths, npvFromCashflow };
}
