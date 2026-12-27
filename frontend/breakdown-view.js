/**
 * Draws the "How was this calculated?" section from the calculator's result.
 */
"use strict";

const README_LINK = "https://github.com/Monoartiam99/SolarPole#%EF%B8%8F-calculation-model--assumptions";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const indian = (value, digits = 0) =>
    value.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });

function tableHtml(headings, rows) {
    const cells = (tag, values) => `<tr>${values.map((value) => `<${tag}>${value}</${tag}>`).join("")}</tr>`;
    return `<div style="overflow-x: auto"><table style="width: 100%; text-align: right; font-size: 0.8rem">
        <thead>${cells("th", headings)}</thead>
        <tbody>${rows.map((row) => cells("td", row)).join("")}</tbody></table></div>`;
}

function breakdownHtml({ inputs, tariff, headline, monthly, cashflow }) {
    const months = monthly.map(({ month, g, factors, adjustment, kwh }) => {
        const other = factors.dust * factors.soiling * factors.firstYearDegradation *
            factors.humidity * factors.azimuth;
        const shown = [factors.temperature, factors.cloud, factors.shading, factors.tilt, other, adjustment];
        return [MONTHS[month - 1], indian(g, 2), ...shown.map((value) => indian(value, 3)), indian(kwh)];
    });
    const years = cashflow.map((row) => row.year === 0
        ? [0, "-", "-", "-", "-", "-", indian(row.net), indian(row.cumulative)]
        : [row.year, indian(row.energy), indian(row.degradation, 3), indian(row.tariff, 2),
            indian(row.savings), indian(row.maintenance), indian(row.net), indian(row.cumulative)]);

    return `<summary>How was this calculated?</summary>
        <p><a href="${README_LINK}" target="_blank" rel="noopener">Formulas and assumptions</a></p>
        <h4>Inputs used</h4>
        <ul>${Object.entries(inputs).map(([label, value]) => `<li>${label}: ${value}</li>`).join("")}</ul>
        <h4>Energy by month (total ${indian(headline.annualKwh)} kWh)</h4>
        ${tableHtml(["Month", "G (kWh/m²/day)", "Temp", "Cloud", "Shading", "Tilt", "Other losses",
            "Model adjustment", "Energy (kWh)"], months)}
        <h4>Tariff and savings, average month</h4>
        ${tableHtml(["Slab units", "Rate (₹)", "Charge (₹)"], tariff.slabs.filter((slab) => slab.units > 0)
            .map((slab) => [indian(slab.units), indian(slab.rate, 2), indian(slab.amount)]))}
        <ul>
            <li>Bill before solar, ${indian(tariff.usage)} units: ₹${indian(tariff.usage * tariff.effectiveRate)}</li>
            <li>Solar used at home: ${indian(tariff.selfUsed)} units × ₹${indian(tariff.effectiveRate, 2)} = ₹${indian(tariff.saved)} saved</li>
            <li>Bill after solar: ₹${indian(tariff.usage * tariff.effectiveRate - tariff.saved)}</li>
            <li>Export credit: ${indian(tariff.exported)} units × ₹${indian(tariff.exportRate, 2)} = ₹${indian(tariff.exportCredit)}</li>
            <li>Total benefit: ₹${indian(tariff.saved + tariff.exportCredit)} a month</li>
        </ul>
        <h4>25-year cash flow</h4>
        ${tableHtml(["Year", "Energy (kWh)", "Degradation", "Tariff (₹/kWh)", "Savings (₹)",
            "Maintenance (₹)", "Net (₹)", "Cumulative (₹)"], years)}
        <p>NPV: ₹${indian(headline.npv)}. IRR: ${indian(headline.irr * 100, 1)}%.
        Payback (net cost ÷ first-year savings): ${indian(headline.paybackYears, 1)} years.</p>`;
}

function renderBreakdown(result) {
    let section = document.getElementById("calcBreakdown");
    if (!section) {
        section = document.createElement("details");
        section.id = "calcBreakdown";
        document.getElementById("main-tab-financial").append(section);
    }
    section.innerHTML = breakdownHtml(result);
}

// Adds the same figures to the report. The built-in PDF font has no rupee sign.
function appendToPdf(doc, { inputs, tariff, headline, monthly, cashflow }, { margin, bottom }) {
    const width = doc.internal.pageSize.getWidth() - 2 * margin;
    let y;
    const newPage = () => {
        doc.addPage();
        y = margin + 5;
    };
    const line = (text, bold = false) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(bold ? 11 : 8);
        doc.setTextColor(30, 30, 30);
        doc.text(text, margin, y);
        y += bold ? 6 : 4.2;
    };
    // A table that does not fit in the space left starts on a new page.
    const table = (title, headings, rows) => {
        if (y + 14 + rows.length * 4.2 > bottom) newPage();
        line(title, true);
        const step = width / headings.length;
        [headings, ...rows].forEach((row, index) => {
            doc.setFont("helvetica", index === 0 ? "bold" : "normal");
            doc.setFontSize(7);
            row.forEach((value, column) => doc.text(String(value), margin + step * (column + 1), y, { align: "right" }));
            y += 4.2;
        });
        y += 5;
    };

    newPage();
    line("How was this calculated?", true);
    Object.entries(inputs).forEach(([label, value]) => line(`${label}: ${value}`));
    y += 4;

    table(`Energy by month (total ${indian(headline.annualKwh)} kWh)`,
        ["Month", "G/day", "Temp", "Cloud", "Shading", "Tilt", "Other", "Adjust.", "kWh"],
        monthly.map(({ month, g, factors, adjustment, kwh }) => {
            const other = factors.dust * factors.soiling * factors.firstYearDegradation *
                factors.humidity * factors.azimuth;
            const shown = [factors.temperature, factors.cloud, factors.shading, factors.tilt, other, adjustment];
            return [MONTHS[month - 1], indian(g, 2), ...shown.map((value) => indian(value, 3)), indian(kwh)];
        }));

    table("Tariff slabs, average month", ["Units", "Rate (Rs)", "Charge (Rs)"],
        tariff.slabs.filter((slab) => slab.units > 0)
            .map((slab) => [indian(slab.units), indian(slab.rate, 2), indian(slab.amount)]));
    const before = tariff.usage * tariff.effectiveRate;
    line(`Bill before solar: Rs ${indian(before)}. Bill after solar: Rs ${indian(before - tariff.saved)}.`);
    line(`Export credit: ${indian(tariff.exported)} units, Rs ${indian(tariff.exportCredit)}.`);
    y += 4;

    table("25-year cash flow", ["Year", "kWh", "Degrad.", "Tariff", "Savings", "Maint.", "Net (Rs)", "Total (Rs)"],
        cashflow.map((row) => row.year === 0
            ? [0, "-", "-", "-", "-", "-", indian(row.net), indian(row.cumulative)]
            : [row.year, indian(row.energy), indian(row.degradation, 3), indian(row.tariff, 2),
                indian(row.savings), indian(row.maintenance), indian(row.net), indian(row.cumulative)]));
    line(`NPV: Rs ${indian(headline.npv)}. IRR: ${indian(headline.irr * 100, 1)}%. Payback: ${indian(headline.paybackYears, 1)} years.`);
}

if (typeof window !== "undefined") {
    window.SolarPoleBreakdownView = { breakdownHtml, renderBreakdown, appendToPdf };
}
