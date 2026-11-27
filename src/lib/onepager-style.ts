// The one-pager's stylesheet, scoped under .vl. Apart from onepager.ts so the page can style the preview without
// shipping the one-pager builder (which runs on the server: functions/_controllers/exports.ts).
export const VL_CSS = `
.vl{--paper:#f3efe7;--surface:#f8f5ef;--tint:#e7e2d7;--ink:#1d211d;--muted:#5d605a;--rule:#d4cec2;--moss:#4a6244;--neg:#9a3b2e;--pos:#3d6838;
  background:var(--paper);color:var(--ink);font:400 14px/22px "Manrope Variable","Manrope","Helvetica Neue",Arial,sans-serif;padding:56px 56px 40px;max-width:900px;margin:0 auto;box-sizing:border-box}
.vl *{box-sizing:border-box}
.vl .serif{font-family:"Instrument Serif","Times New Roman",Georgia,serif;font-weight:400}
.vl header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;padding-bottom:16px;border-bottom:1px solid var(--ink)}
.vl h1{font-family:"Instrument Serif","Times New Roman",Georgia,serif;font-weight:400;font-size:52px;line-height:52px;letter-spacing:-.01em;margin:0}
.vl .eyebrow{font-size:11px;line-height:16px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--moss)}
.vl .meta{color:var(--muted);text-align:right;font-size:13px;line-height:20px}
.vl .stand{font-family:"Instrument Serif","Times New Roman",Georgia,serif;font-size:22px;line-height:30px;margin:32px 0 28px;max-width:62ch}
.vl .kf{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.vl .kf>div{padding:20px 20px 18px;border-left:1px solid var(--rule)}.vl .kf>div:first-child{border-left:0;padding-left:0}
.vl .kf b{display:block;font-family:"Instrument Serif","Times New Roman",Georgia,serif;font-weight:400;font-size:36px;line-height:40px;font-variant-numeric:tabular-nums}
.vl .kf span{color:var(--muted);font-size:13px}
.vl .cols{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:40px;margin-top:40px}
.vl .side{border-left:1px solid var(--rule);padding-left:28px}
.vl h2{font-family:"Instrument Serif","Times New Roman",Georgia,serif;font-weight:400;font-size:26px;line-height:30px;margin:6px 0 14px}
.vl section+section{margin-top:40px}
.vl table{width:100%;border-collapse:collapse;font-size:13px;line-height:20px;font-variant-numeric:tabular-nums;background:var(--surface)}
.vl th{font-weight:600;color:var(--muted);text-align:right;padding:8px 12px;border-bottom:1px solid var(--rule)}
.vl th:first-child,.vl td:first-child{text-align:left}
.vl td{padding:8px 12px;border-bottom:1px solid var(--rule);text-align:right}
.vl tr.total td{border-top:1px solid var(--moss);font-weight:600;background:var(--tint)}
.vl .src{font-size:11px;line-height:16px;color:var(--muted);margin-top:8px}
.vl .neg{color:var(--neg)}
.vl ol{margin:0;padding:0;list-style:none}.vl ol li{padding:10px 0;border-bottom:1px solid var(--rule)}.vl ol li:first-child{padding-top:0}
.vl ol b{display:block;font-weight:600}.vl ol span{color:var(--muted);font-size:13px}
.vl .sw{display:inline-block;width:8px;height:8px;border-radius:999px;margin-right:8px;vertical-align:1px}
.vl footer{margin-top:44px;padding-top:12px;border-top:1px solid var(--rule);display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:11px;color:var(--muted)}
.vl a{color:var(--moss)}
@media (max-width:640px){.vl{padding:28px 18px}.vl h1{font-size:38px;line-height:40px}.vl .kf{grid-template-columns:repeat(2,minmax(0,1fr))}.vl .kf>div:nth-child(3){border-left:0;padding-left:0}.vl .kf>div:nth-child(n+3){border-top:1px solid var(--rule)}.vl .cols{grid-template-columns:1fr}.vl .side{border-left:0;padding-left:0}}
@media print{@page{size:A4;margin:14mm}.vl{padding:0;max-width:none}}
`
