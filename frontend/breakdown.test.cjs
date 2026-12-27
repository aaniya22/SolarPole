const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "breakdown.js"), "utf8"), context);
const { reconcileMonths } = context.window.SolarPoleBreakdown;

test("monthly rows sum exactly to the headline annual energy", () => {
    const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, rawKwh: 333.333 + i * 7.77 }));
    const rows = reconcileMonths(months, 4757.49);
    assert.strictEqual(rows.reduce((sum, row) => sum + row.kwh, 0), 4757);
});

test("NPV discounts each cash-flow year and leaves year 0 as is", () => {
    const cashflow = [{ year: 0, net: -1000 }, { year: 1, net: 540 }, { year: 2, net: 583.2 }];
    const npv = context.window.SolarPoleBreakdown.npvFromCashflow(cashflow, 0.08);
    assert.ok(Math.abs(npv - 0) < 1e-9);
});

test("500 units are charged across three slabs", () => {
    const slabs = context.window.SolarPoleBreakdown.slabCharges(500);
    assert.strictEqual(slabs.reduce((sum, slab) => sum + slab.amount, 0), 2150);
});
