/**
 * Generates and downloads/prints an official Cluon Recovery Receipt & Spot Pass.
 */
export function downloadRecoveryReceipt({
  receiptId,
  recoveryCode,
  mode = 'standard',
  tier = 'everyday',
  passStatus = '',
  itemTitle,
  category,
  pickupLocation,
  finderContact,
  confidence,
  spotInstructions,
  timestamp,
}) {
  const modeLabel =
    passStatus ||
    (mode === 'document_proof'
      ? 'DOCUMENT PROOF VERIFIED'
      : mode === 'spot_verification'
      ? 'SPOT VERIFICATION PASS'
      : mode === 'photo_match'
      ? 'VISUAL PHOTO / SELFIE VERIFIED'
      : 'ZERO-KNOWLEDGE CLUE VERIFIED');

  const tierLabel =
    tier === 'high_value'
      ? 'TIER B — HIGH-VALUE ASSET PROTECTION (FINAL SPOT CHECK REQUIRED)'
      : 'TIER A — EVERYDAY CAMPUS ASSET';

  const issuedAt = new Date(timestamp || Date.now()).toLocaleString();

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Cluon Recovery Receipt — ${receiptId || recoveryCode}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #050811; color: #f8fafc; margin: 0; padding: 32px; }
    .card { max-width: 640px; margin: 0 auto; background: #0b1224; border: 1px solid #00f0ff55; border-radius: 20px; padding: 28px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; background: #10b98125; color: #10b981; border: 1px solid #10b98160; }
    h1 { margin: 12px 0 4px; font-size: 22px; }
    .sub { color: #94a3b8; font-size: 12px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 18px 0; }
    .box { background: #060b17; border: 1px solid #ffffff1a; border-radius: 12px; padding: 12px; }
    .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; margin-bottom: 4px; }
    .val { font-size: 14px; font-weight: 700; color: #ffffff; }
    .cyan { color: #00f0ff; font-family: monospace; font-size: 16px; }
    .emerald { color: #10b981; font-family: monospace; font-size: 16px; }
    .rule { background: #00f0ff12; border: 1px solid #00f0ff40; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.5; color: #e2e8f0; margin-top: 14px; }
    .footer { margin-top: 20px; padding-top: 14px; border-top: 1px solid #ffffff1a; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { background: #ffffff; color: #0f172a; } .card { background: #ffffff; border: 2px solid #0f172a; box-shadow: none; } .box { background: #f8fafc; border-color: #cbd5e1; } .val { color: #0f172a; } }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">${modeLabel}</span>
    <h1>CLUON CAMPUS RECOVERY RECEIPT</h1>
    <div class="sub">${tierLabel} · PromptWars × BESTIU</div>

    <div class="grid">
      <div class="box"><div class="lbl">Receipt ID</div><div class="val cyan">${receiptId || 'RCP-000000'}</div></div>
      <div class="box"><div class="lbl">Recovery Token</div><div class="val emerald">${recoveryCode || 'CLN-000000'}</div></div>
      <div class="box"><div class="lbl">Verified Item</div><div class="val">${itemTitle || 'Campus Asset'} (${category || 'General'})</div></div>
      <div class="box"><div class="lbl">Confidence Score</div><div class="val">${confidence || 90}%</div></div>
      <div class="box"><div class="lbl">Spot / Pickup Location</div><div class="val">${pickupLocation || 'BESTIU Campus Security Desk'}</div></div>
      <div class="box"><div class="lbl">Identifier / Custodian</div><div class="val">${finderContact || 'Campus Security Desk'}</div></div>
    </div>

    <div class="rule">
      <strong>On-Spot Handover Protocol:</strong><br/>
      ${spotInstructions || 'Present this Receipt ID, Recovery Token, and Campus ID at the pickup desk.'}
    </div>

    <div class="footer">
      <span>Issued: ${issuedAt}</span>
      <span>CLUON NEURAL CORE v2.6</span>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Cluon-Receipt-${receiptId || recoveryCode || 'Pass'}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
