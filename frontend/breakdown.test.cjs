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
