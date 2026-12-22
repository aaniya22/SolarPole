const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// subsidy.js is a classic browser script, so load it the way azimuth.test.cjs does.
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "subsidy.js"), "utf8"), context);
const { calculateSubsidy } = context.window.SolarPoleSubsidy;
const [scheme] = require("./public/data/subsidies.json").schemes;

test("matches the MNRE guideline examples", () => {
    assert.strictEqual(calculateSubsidy(scheme, 1.5, "Delhi"), 45000);
    assert.strictEqual(calculateSubsidy(scheme, 2.5, "Delhi"), 69000);
    assert.strictEqual(calculateSubsidy(scheme, 6, "Delhi"), 78000);
});

test("band boundaries", () => {
    assert.strictEqual(calculateSubsidy(scheme, 2, "Delhi"), 60000);
    assert.strictEqual(calculateSubsidy(scheme, 3, "Delhi"), 78000);
});

test("special category states get the higher rates and cap", () => {
    assert.strictEqual(calculateSubsidy(scheme, 2, "Uttarakhand"), 66000);
    assert.strictEqual(calculateSubsidy(scheme, 5.5, "Uttarakhand"), 85800);
});

test("cap is applied even if the bands add up to more", () => {
    assert.strictEqual(calculateSubsidy({ ...scheme, capInr: { general: 50000 } }, 3, "Delhi"), 50000);
});

test("no scheme or no system means no subsidy", () => {
    assert.strictEqual(calculateSubsidy(undefined, 3, "Delhi"), 0);
    assert.strictEqual(calculateSubsidy(scheme, 0, "Delhi"), 0);
});
