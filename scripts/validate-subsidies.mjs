import { readFileSync } from "node:fs";

const file = new URL("../frontend/public/data/subsidies.json", import.meta.url);
const { schemaVersion, schemes } = JSON.parse(readFileSync(file, "utf8"));
const errors = [];
const isAmount = (value) => Number.isFinite(value) && value > 0;
const isDate = (value) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value);

if (schemaVersion !== 1) errors.push("schemaVersion must be 1");
if (!Array.isArray(schemes) || schemes.length === 0) errors.push("schemes is empty");

for (const scheme of schemes ?? []) {
    const fail = (message) => errors.push(`${scheme.id}: ${message}`);
    const bands = scheme.bands ?? [];

    if (!scheme.id || !scheme.name) fail("id and name are required");
    if (!scheme.source?.startsWith("https://")) fail("source must be an https URL");
    if (!isDate(scheme.lastVerified)) fail("lastVerified is not a valid date");
    else if (Date.parse(scheme.lastVerified) > Date.now()) fail("lastVerified is in the future");
    if (!isDate(scheme.validUntil)) fail("validUntil is not a valid date");
    if (bands.length === 0) fail("bands is empty");

    bands.forEach((band, i) => {
        if (!(band.fromKw >= 0 && band.toKw > band.fromKw)) fail(`band ${i} has a bad range`);
        if (i > 0 && band.fromKw < bands[i - 1].toKw) fail(`band ${i} overlaps the one before`);
    });

    for (const type of ["general", "special"]) {
        if (!isAmount(scheme.capInr?.[type])) fail(`capInr.${type} is missing`);
        if (!bands.every((band) => isAmount(band.perKwInr?.[type]))) fail(`a band lacks perKwInr.${type}`);
    }
}

if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
}
console.log("subsidies.json is valid");
