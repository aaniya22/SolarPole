/**
 * PM Surya Ghar central subsidy calculation.
 * Rates and caps come from public/data/subsidies.json.
 */
"use strict";

// Part capacity is pro-rated, as in the MNRE guideline examples.
function calculateSubsidy(scheme, systemSizeKW, state) {
    if (!scheme || !(systemSizeKW > 0)) return 0;
    const type = scheme.specialCategoryStates.includes(state) ? "special" : "general";
    const amount = scheme.bands.reduce((total, band) => {
        const kwInBand = Math.max(0, Math.min(systemSizeKW, band.toKw) - band.fromKw);
        return total + kwInBand * band.perKwInr[type];
    }, 0);
    return Math.round(Math.min(amount, scheme.capInr[type]));
}

if (typeof window !== "undefined") {
    window.SolarPoleSubsidy = { calculateSubsidy };
}
