export const calendarStyle=`
.ft-room{display:inline-flex;align-items:center;margin:3px 0 2px;padding:3px 9px;border-radius:999px;background:#f1e9f8;color:#70448b;font:700 11px/1.4 "Open Sans",system-ui;white-space:nowrap}
.ft-calendar,[data-ft-dialog]{--ft-violet:#7225b5;--ft-pink:#c12880;--ft-ink:#261b36;--ft-soft:#f6f1fb;--ft-line:#e9dfef;font-family:Montserrat,"Open Sans",system-ui,sans-serif}
.ft-calendar{display:flex;align-items:center;justify-content:center;gap:8px;position:relative;z-index:30;margin:8px;max-width:calc(100% - 16px);min-height:44px;padding:11px 16px;border:0;border-radius:999px;font-size:12px;line-height:1.35;font-weight:700;color:white;background:linear-gradient(110deg,#301747,#622b83);box-shadow:0 3px 10px #51217c20;cursor:pointer;transition:background .18s,box-shadow .18s,transform .18s}
.ft-calendar svg{flex-shrink:0;width:17px;height:17px;color:#edc8ff}
.ft-calendar:hover{background:linear-gradient(110deg,#642699,#942564);box-shadow:0 5px 16px #7225b530}
.ft-calendar:active{transform:scale(.98)}
.ft-calendar:focus-visible,[data-ft-dialog] button:focus-visible,[data-ft-dialog] summary:focus-visible,[data-ft-dialog] input:focus-visible{outline:3px solid #9a55ce;outline-offset:3px}
[data-ft-dialog]{box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:90vh;max-height:calc(100dvh - 24px);margin:auto;padding:26px;border:1px solid #eee5f4;border-radius:26px;overflow:auto;background:linear-gradient(155deg,#fff,#fcfaff);color:var(--ft-ink);box-shadow:0 24px 80px #23133240;font-size:14px;line-height:1.5;color-scheme:light}
[data-ft-dialog]::backdrop{background:#1b102c85;backdrop-filter:blur(5px)}
[data-ft-dialog] .ft-dialog-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
[data-ft-dialog] .ft-eyebrow{display:flex;align-items:center;gap:7px;color:var(--ft-violet);font-size:10px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase}
[data-ft-dialog] .ft-eyebrow::before{content:'';width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#a855f7,#ec4899)}
[data-ft-dialog] .ft-close{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border:0;border-radius:50%;background:#f1eaf7;color:#715981;cursor:pointer}
[data-ft-dialog] .ft-close:hover{background:#e8dcf2}
[data-ft-dialog] h2{margin:0 0 4px;font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-.4px;color:var(--ft-ink)}
[data-ft-dialog] .ft-teachers{margin:0 0 18px;font-size:12px;color:#7a6c85}
[data-ft-dialog] details{margin:18px 0}
[data-ft-dialog] summary{display:flex;align-items:center;gap:12px;min-height:68px;padding:12px 14px;list-style:none;border:1px solid var(--ft-line);border-radius:16px;background:var(--ft-soft);cursor:pointer;transition:border-color .18s,background .18s}
[data-ft-dialog] summary::-webkit-details-marker{display:none}
[data-ft-dialog] summary::marker{content:''}
[data-ft-dialog] summary:hover{border-color:#c3a0dc;background:#f1e8f9}
[data-ft-dialog] .ft-date-icon{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border-radius:11px;background:#fff;color:var(--ft-violet);box-shadow:0 2px 6px #54216e09}
[data-ft-dialog] .ft-date-text{flex:1;min-width:0}
[data-ft-dialog] [data-ft-date]{margin:0;font-size:13px;font-weight:700;color:var(--ft-ink);overflow-wrap:anywhere}
[data-ft-dialog] .ft-date-change{display:block;margin-top:3px;font-size:11px;font-weight:600;color:var(--ft-violet)}
[data-ft-dialog] .ft-date-chevron{width:16px;height:16px;flex-shrink:0;color:#9c80af;transition:transform .18s}
[data-ft-dialog] details[open] .ft-date-chevron{transform:rotate(90deg)}
[data-ft-dialog] .ft-date-fields{padding:14px 2px 0}
[data-ft-dialog] label{display:block;font-size:11px;font-weight:600;color:#7a6c85}
[data-ft-dialog] input[type=date]{display:block;box-sizing:border-box;appearance:none;-webkit-appearance:none;width:100%;min-width:0;min-height:48px;margin:6px 0 10px;padding:11px 14px;border:1px solid #dfcfe9;border-radius:12px;background:white;color:var(--ft-ink);font:600 16px "Open Sans",system-ui;text-align:left}
[data-ft-dialog] input::-webkit-date-and-time-value{text-align:left}
[data-ft-dialog] input::-webkit-calendar-picker-indicator{cursor:pointer;opacity:.65}
[data-ft-dialog] .ft-week-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
[data-ft-dialog] .ft-week-actions button{display:flex;align-items:center;justify-content:center;gap:5px;min-height:42px;padding:9px 6px;border:1px solid var(--ft-line);border-radius:12px;background:#fff;color:#715483;font:600 11px "Open Sans",system-ui;cursor:pointer}
[data-ft-dialog] .ft-week-actions svg{width:14px;height:14px;flex-shrink:0}
[data-ft-dialog] .ft-actions{display:grid;grid-template-columns:1fr;gap:9px}
[data-ft-dialog] .ft-actions button{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:12px 16px;border:1px solid var(--ft-line);border-radius:16px;background:#fff;color:var(--ft-ink);font:600 13px/1.35 Montserrat,"Open Sans",system-ui;text-align:left;cursor:pointer;box-shadow:0 2px 5px #36174d04;transition:background .18s,border-color .18s,transform .18s}
[data-ft-dialog] .ft-actions button svg{flex-shrink:0;width:21px;height:21px;color:var(--ft-violet)}
[data-ft-dialog] .ft-actions button:hover{border-color:#cba6e3;background:#faf5fe}
[data-ft-dialog] .ft-actions button:active{transform:scale(.99)}
[data-ft-dialog] .ft-actions .ft-action-primary{background:linear-gradient(110deg,#592082,#872771);border-color:transparent;color:#fff;box-shadow:0 5px 16px #6c258529}
[data-ft-dialog] .ft-actions .ft-action-primary svg{color:#f3d9ff}
[data-ft-dialog] .ft-actions .ft-action-primary:hover{background:linear-gradient(110deg,#6e2b9d,#a22c83);border-color:transparent}
[data-ft-dialog] .ft-note{margin:16px 0 0;color:#93839d;font:11px/1.5 "Open Sans",system-ui;text-align:center}
[data-ft-dialog] [role=status]{margin:12px 0 0;color:#745188;font-size:12px;line-height:1.5}
[data-ft-dialog] [role=status]:empty{display:none}
@media(prefers-reduced-motion:reduce){.ft-calendar,[data-ft-dialog] *{transition:none!important}}
`;
