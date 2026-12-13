"use client";

import React, { useRef } from "react";
import type { ParsedModel, BuildVolume, MaterialProfile } from "@/types/stl";
import type { SampleModel } from "@/data/sample-models";
import {
  Printer,
  X,
  FileText,
  Box,
} from "lucide-react";
import { formatCount, formatPrintDuration } from "@/lib/geometry-utils";

export interface PrintInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  model: ParsedModel | null;
  sample: SampleModel | null;
  printer: BuildVolume;
  material: MaterialProfile;
  infillPercent: number;
  filamentPrice: number;
  filamentMass: number;
  printHours: number;
  machineWatts: number;
  kwhPrice: number;
  wastePercent: number;
  materialCost: number;
  electricityCost: number;
  wasteCost: number;
  totalCost: number;
}

export function PrintInvoiceModal({
  isOpen,
  onClose,
  model,
  sample,
  printer,
  material,
  infillPercent,
  filamentPrice,
  filamentMass,
  printHours,
  machineWatts,
  kwhPrice,
  wastePercent,
  materialCost,
  electricityCost,
  wasteCost,
  totalCost,
}: PrintInvoiceModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  // Clean, realistic estimate reference and date
  const today = new Date();
  const dateStr = today.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const estimateId = `EST-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}-${(
    (today.getDate() * 137 + (filamentMass || 45) * 19) %
    9000 +
    1000
  ).toFixed(0)}`;

  // Determine model name & thumbnail
  const modelName = model?.name || sample?.name || "3D Fabrication Model";
  const thumbnailUrl = sample?.thumbnailUrl || null;
  const dimensions = model?.dimensionsMm
    ? `${model.dimensionsMm.x.toFixed(1)} × ${model.dimensionsMm.y.toFixed(1)} × ${model.dimensionsMm.z.toFixed(1)} mm`
    : sample?.dimensionsMm
    ? `${sample.dimensionsMm.x} × ${sample.dimensionsMm.y} × ${sample.dimensionsMm.z} mm`
    : "100.0 × 100.0 × 100.0 mm";
  const netVolume = model?.volumeMm3
    ? `${(model.volumeMm3 / 1000).toFixed(1)} cm³`
    : `${(filamentMass / material.densityGCm3).toFixed(1)} cm³`;
  const triangles = model?.triangleCount
    ? formatCount(model.triangleCount)
    : sample?.triangles
    ? formatCount(sample.triangles)
    : "50,000+";

  const kwhConsumption = ((machineWatts * printHours) / 1000).toFixed(2);
  const wasteMass = ((filamentMass * wastePercent) / 100).toFixed(1);

  // Clean, minimal, production-ready standalone HTML estimate document
  const generateInvoiceHtml = () => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PrintMate AI - Estimate ${estimateId}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #111827;
      background: #ffffff !important;
      font-size: 11px;
      line-height: 1.45;
      padding: 14mm 16mm;
      max-width: 820px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .brand-title {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #111827;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .brand-badge {
      background: #f59e0b;
      color: #111827;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 4px;
      display: inline-block;
    }
    .company-sub {
      font-size: 10.5px;
      color: #4b5563;
      margin-top: 3px;
    }
    .meta-box {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 10px;
      min-width: 190px;
      text-align: right;
    }
    .meta-title {
      color: #d97706;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 3px;
      font-size: 10px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      margin-top: 2px;
    }
    .meta-label { color: #6b7280; }
    .meta-val { font-weight: 600; color: #111827; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }

    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 10px;
      margin-bottom: 12px;
      font-size: 10.5px;
    }
    .sec-label {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #6b7280;
      margin-bottom: 2px;
    }
    .sec-heading {
      font-size: 12px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 1px;
    }

    .model-card {
      display: flex;
      align-items: center;
      gap: 14px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 12px;
    }
    .thumb-wrap {
      width: 90px;
      height: 72px;
      border-radius: 5px;
      background: #0f172a;
      border: 1px solid #cbd5e1;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .thumb-img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
    .model-details {
      flex: 1;
    }
    .model-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 3px;
    }
    .specs-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 9.5px;
      border-top: 1px solid #e5e7eb;
      padding-top: 5px;
      margin-top: 4px;
    }
    .spec-item span:first-child { color: #6b7280; display: block; font-size: 8.5px; }
    .spec-item span:last-child { font-weight: 600; color: #111827; }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 10.5px;
    }
    th {
      background: #f3f4f6;
      color: #374151;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 9px;
      letter-spacing: 0.5px;
      padding: 6px 8px;
      border-top: 1px solid #e5e7eb;
      border-bottom: 1px solid #d1d5db;
    }
    td {
      padding: 7px 8px;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: top;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .item-name { font-weight: 700; color: #111827; font-size: 11px; }
    .item-desc { color: #4b5563; font-size: 9px; margin-top: 1px; }
    .num { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }

    .summary-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      margin-bottom: 16px;
    }
    .notes-box {
      flex: 1;
      font-size: 9.5px;
      color: #6b7280;
      line-height: 1.45;
    }
    .calc-box {
      width: 250px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 9px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10.5px;
    }
    .calc-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 3px;
      color: #4b5563;
    }
    .calc-total {
      border-top: 2px solid #d1d5db;
      padding-top: 6px;
      margin-top: 5px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-family: -apple-system, sans-serif;
      font-weight: 800;
      font-size: 12.5px;
      color: #111827;
    }
    .total-amount {
      color: #d97706;
      font-size: 16px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }

    .footer-line {
      border-top: 1px solid #e5e7eb;
      padding-top: 10px;
      text-align: center;
      font-size: 9.5px;
      color: #6b7280;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand-title">
        <span class="brand-badge">PRINTMATE AI</span>
        <span>Print Cost Estimate</span>
      </div>
      <div class="company-sub">
        Precision 3D Pre-Slicing &amp; Geometry Cost Estimator
      </div>
    </div>
    <div class="meta-box">
      <div class="meta-title">3D Print Estimate</div>
      <div class="meta-row"><span class="meta-label">Estimate ID:</span><span class="meta-val">${estimateId}</span></div>
      <div class="meta-row"><span class="meta-label">Date:</span><span class="meta-val">${dateStr}</span></div>
    </div>
  </div>

  <div class="grid-2">
    <div>
      <div class="sec-label">Model &amp; Infill</div>
      <div class="sec-heading">${modelName}</div>
      <div style="color:#4b5563;">Infill Density: ${infillPercent}% Gyroid / Grid</div>
    </div>
    <div style="text-align: right;">
      <div class="sec-label">Hardware &amp; Material</div>
      <div class="sec-heading">${printer.name}</div>
      <div style="color:#4b5563;">Material: <strong>${material.name}</strong> (${material.densityGCm3} g/cm³)</div>
    </div>
  </div>

  <div class="model-card">
    <div class="thumb-wrap">
      ${
        thumbnailUrl
          ? `<img class="thumb-img" src="${thumbnailUrl}" alt="${modelName}" />`
          : `<div style="color:#94a3b8; font-size:9px; font-family:monospace; text-align:center;">3D MODEL</div>`
      }
    </div>
    <div class="model-details">
      <div class="model-title">${modelName}</div>
      <div class="specs-grid">
        <div class="spec-item"><span>DIMENSIONS</span><span>${dimensions}</span></div>
        <div class="spec-item"><span>VOLUME</span><span style="color:#d97706;">${netVolume}</span></div>
        <div class="spec-item"><span>GEOMETRY</span><span>${triangles} faces</span></div>
        <div class="spec-item"><span>PRINT TIME</span><span>${formatPrintDuration(printHours)}</span></div>
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="text-center" style="width:30px;">#</th>
        <th>Description</th>
        <th class="text-right">Tariff Rate</th>
        <th class="text-right">Consumption</th>
        <th class="text-right">Amount (₹)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="text-center num" style="color:#6b7280;">1</td>
        <td>
          <div class="item-name">${material.name} Filament</div>
          <div class="item-desc">Polymer spool consumption at ${infillPercent}% infill.</div>
        </td>
        <td class="text-right num">₹${filamentPrice.toFixed(2)}/kg</td>
        <td class="text-right num">${filamentMass} g</td>
        <td class="text-right num" style="font-weight:700;">₹${materialCost.toFixed(2)}</td>
      </tr>
      <tr>
        <td class="text-center num" style="color:#6b7280;">2</td>
        <td>
          <div class="item-name">Machine Electricity</div>
          <div class="item-desc">Heated bed &amp; hotend power (${machineWatts}W active load across ${formatPrintDuration(printHours)}).</div>
        </td>
        <td class="text-right num">₹${kwhPrice.toFixed(2)}/kWh</td>
        <td class="text-right num">${kwhConsumption} kWh</td>
        <td class="text-right num" style="font-weight:700;">₹${electricityCost.toFixed(2)}</td>
      </tr>
      <tr>
        <td class="text-center num" style="color:#6b7280;">3</td>
        <td>
          <div class="item-name">Purge &amp; Waste Buffer</div>
          <div class="item-desc">Nozzle priming line &amp; ${wastePercent}% thermal buffer.</div>
        </td>
        <td class="text-right num">${wastePercent}% Rate</td>
        <td class="text-right num">${wasteMass} g</td>
        <td class="text-right num" style="font-weight:700;">₹${wasteCost.toFixed(2)}</td>
      </tr>
    </tbody>
  </table>

  <div class="summary-section">
    <div class="notes-box">
      <strong>Estimation Notes:</strong><br/>
      Calculated from 3D mesh geometry volume, polymer density, and machine power draw at standard Indian market rates.
    </div>
    <div class="calc-box">
      <div class="calc-row"><span>Material Cost:</span><span class="num">₹${materialCost.toFixed(2)}</span></div>
      <div class="calc-row"><span>Machine Power:</span><span class="num">₹${electricityCost.toFixed(2)}</span></div>
      <div class="calc-row"><span>Purge &amp; Waste:</span><span class="num">₹${wasteCost.toFixed(2)}</span></div>
      <div class="calc-total">
        <span>Estimated Total:</span>
        <span class="total-amount">₹${totalCost.toFixed(2)}</span>
      </div>
    </div>
  </div>

  <div class="footer-line">
    PrintMate AI · Precision 3D Pre-Slicing Workbench
  </div>
</body>
</html>`;
  };

  // Robust, zero-blank-page iframe print trigger
  const handlePrint = () => {
    const html = generateInvoiceHtml();

    const oldIframe = document.getElementById("printmate-invoice-print-frame");
    if (oldIframe) {
      oldIframe.remove();
    }

    const iframe = document.createElement("iframe");
    iframe.id = "printmate-invoice-print-frame";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const doPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.print();
      }
    };

    const img = doc.querySelector("img");
    if (img && !img.complete) {
      img.onload = () => setTimeout(doPrint, 80);
      img.onerror = () => doPrint();
    } else {
      setTimeout(doPrint, 100);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs overflow-y-auto">
      {/* Container Card */}
      <div className="relative w-full max-w-3xl bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl text-neutral-100 my-auto overflow-hidden">
        {/* Screen Controls Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-neutral-950 border-b border-neutral-800 flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-500">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-white flex items-center gap-2">
                <span>3D Print Cost Estimate</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-normal">
                  Synced
                </span>
              </h2>
              <p className="text-[11px] text-neutral-400">
                Print estimate in Indian Rupees (₹) based on model geometry and machine parameters.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-medium text-xs shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Download / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer ml-1"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SCREEN PREVIEW OF ESTIMATE */}
        <div
          ref={invoiceRef}
          className="p-6 sm:p-7 bg-neutral-950 text-neutral-200 font-sans"
        >
          {/* Header Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center text-neutral-950 font-bold text-sm shadow-sm">
                  P
                </div>
                <div>
                  <h1 className="text-base font-bold tracking-tight text-white">
                    PRINTMATE AI
                  </h1>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block">
                    Print Cost Estimate
                  </span>
                </div>
              </div>

              <p className="mt-1.5 text-xs text-neutral-400">
                Precision 3D Pre-Slicing &amp; Geometry Cost Estimator
              </p>
            </div>

            <div className="text-left sm:text-right font-mono text-xs space-y-1 bg-neutral-900/60 p-3 rounded-lg border border-neutral-800/80">
              <div className="text-amber-400 font-bold text-xs uppercase tracking-wider">
                3D PRINT ESTIMATE
              </div>
              <div className="flex justify-between sm:justify-end gap-3 text-neutral-300">
                <span className="text-neutral-500">Estimate ID:</span>
                <span className="font-semibold text-white">{estimateId}</span>
              </div>
              <div className="flex justify-between sm:justify-end gap-3 text-neutral-300">
                <span className="text-neutral-500">Date:</span>
                <span>{dateStr}</span>
              </div>
            </div>
          </div>

          {/* Job Details & Machine Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-neutral-800 text-xs">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                Model &amp; Infill
              </span>
              <p className="font-semibold text-white text-sm">{modelName}</p>
              <p className="text-neutral-400">Infill Density: {infillPercent}% Gyroid / Grid</p>
            </div>

            <div className="space-y-1 sm:text-right">
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                Hardware &amp; Material
              </span>
              <p className="font-semibold text-white text-sm">
                {printer.name}
              </p>
              <p className="text-neutral-400">
                Material: <strong className="text-amber-400">{material.name}</strong> ({material.densityGCm3} g/cm³)
              </p>
            </div>
          </div>

          {/* 3D Model Technical Geometry Card (Includes Model Thumbnail) */}
          <div className="my-4 p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800 flex flex-col sm:flex-row items-center gap-4">
            {/* Thumbnail Box */}
            <div className="relative w-32 h-24 rounded-lg bg-neutral-950 border border-neutral-800 overflow-hidden flex items-center justify-center shrink-0">
              {thumbnailUrl ? (
                <img
                  src={thumbnailUrl}
                  alt={modelName}
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 text-neutral-500 p-2 text-center">
                  <Box className="w-6 h-6 text-amber-500/70" />
                  <span className="text-[9px] font-mono uppercase">3D CAD Model</span>
                </div>
              )}
            </div>

            {/* Geometry Details */}
            <div className="flex-1 space-y-2 w-full text-xs">
              <h3 className="text-sm font-bold text-white">
                {modelName}
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-800 font-mono text-[11px]">
                <div>
                  <span className="text-neutral-500 block text-[10px]">Dimensions</span>
                  <span className="text-neutral-200 font-medium">{dimensions}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block text-[10px]">Volume</span>
                  <span className="text-amber-400 font-medium">{netVolume}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block text-[10px]">Geometry</span>
                  <span className="text-neutral-200 font-medium">{triangles} faces</span>
                </div>
                <div>
                  <span className="text-neutral-500 block text-[10px]">Print Time</span>
                  <span className="text-neutral-200 font-medium">{formatPrintDuration(printHours)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Cost Breakdown Schedule */}
          <div className="mt-4">
            <div className="overflow-x-auto rounded-lg border border-neutral-800">
              <table className="w-full text-left text-xs font-mono border-collapse">
                <thead>
                  <tr className="bg-neutral-900 text-neutral-400 border-b border-neutral-800">
                    <th className="py-2 px-3 w-10 text-center">#</th>
                    <th className="py-2 px-3">Description</th>
                    <th className="py-2 px-3 text-right">Tariff Rate</th>
                    <th className="py-2 px-3 text-right">Consumption</th>
                    <th className="py-2 px-4 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {/* Row 1: Material */}
                  <tr className="hover:bg-neutral-900/40">
                    <td className="py-2.5 px-3 text-center text-neutral-500">1</td>
                    <td className="py-2.5 px-3">
                      <div className="font-sans font-semibold text-white">
                        {material.name} Filament
                      </div>
                      <div className="text-[11px] text-neutral-400 font-sans">
                        Polymer spool allocation at {infillPercent}% infill.
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-300">
                      ₹{filamentPrice.toFixed(2)}/kg
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-300">
                      {filamentMass} g
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-neutral-100">
                      ₹{materialCost.toFixed(2)}
                    </td>
                  </tr>

                  {/* Row 2: Electricity */}
                  <tr className="hover:bg-neutral-900/40">
                    <td className="py-2.5 px-3 text-center text-neutral-500">2</td>
                    <td className="py-2.5 px-3">
                      <div className="font-sans font-semibold text-white">
                        Machine Electricity
                      </div>
                      <div className="text-[11px] text-neutral-400 font-sans">
                        Heated bed &amp; hotend ({machineWatts}W across {formatPrintDuration(printHours)}).
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-300">
                      ₹{kwhPrice.toFixed(2)}/kWh
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-300">
                      {kwhConsumption} kWh
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-neutral-100">
                      ₹{electricityCost.toFixed(2)}
                    </td>
                  </tr>

                  {/* Row 3: Waste & Purge */}
                  <tr className="hover:bg-neutral-900/40">
                    <td className="py-2.5 px-3 text-center text-neutral-500">3</td>
                    <td className="py-2.5 px-3">
                      <div className="font-sans font-semibold text-white">
                        Purge &amp; Waste Buffer
                      </div>
                      <div className="text-[11px] text-neutral-400 font-sans">
                        Prime line &amp; {wastePercent}% margin.
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-300">
                      {wastePercent}% Rate
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-300">
                      {wasteMass} g
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-neutral-100">
                      ₹{wasteCost.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Grand Total & Summary Box */}
          <div className="mt-4 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div className="text-xs text-neutral-400 max-w-sm space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 block">
                Estimation Notes
              </span>
              <p className="leading-relaxed text-[11px]">
                Calculated from 3D geometry volume, polymer density, and machine power draw at standard Indian market rates.
              </p>
            </div>

            <div className="w-full sm:w-72 bg-neutral-900 p-3.5 rounded-xl border border-neutral-800 font-mono text-xs space-y-1.5">
              <div className="flex justify-between text-neutral-400">
                <span>Material Cost:</span>
                <span className="text-neutral-200 font-semibold">₹{materialCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Machine Power:</span>
                <span className="text-neutral-200 font-semibold">₹{electricityCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Purge &amp; Waste:</span>
                <span className="text-neutral-200 font-semibold">₹{wasteCost.toFixed(2)}</span>
              </div>

              <div className="pt-2 border-t border-neutral-700 flex justify-between items-baseline">
                <span className="font-sans font-bold text-sm text-white">
                  Estimated Total:
                </span>
                <span className="text-lg font-bold text-amber-400 font-mono">
                  ₹{totalCost.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Clean 1-Line Footer */}
          <div className="mt-6 pt-3 border-t border-neutral-800 text-center text-xs font-mono text-neutral-500">
            PrintMate AI · Precision 3D Pre-Slicing Workbench
          </div>
        </div>
      </div>
    </div>
  );
}
