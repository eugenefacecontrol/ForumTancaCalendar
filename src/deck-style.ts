export const deckStyle=`
.ft-deck-controls,.ft-deck-footer,.ft-view-switch,.ft-deck-open,.ft-deck-room{display:none}
@media(max-width:767px){
 [data-ft-view=cards] [data-ft-hero]{display:none!important}
 .ft-mobile-tools{gap:8px}
 .ft-mobile-tools > button{min-width:84px;padding:8px 12px}
 .ft-mobile-hint{display:none}
 .ft-view-switch{display:flex;flex:1;padding:3px;gap:3px;border:1px solid #e8dcef;border-radius:999px;background:#f6f1fa}
 .ft-view-switch button{min-width:0!important;min-height:38px;flex:1;border:0;background:transparent;padding:7px 10px;color:#836a91;font-size:12px}
 .ft-view-switch button[aria-pressed=true]{background:linear-gradient(110deg,#632697,#93266c);color:white;box-shadow:0 2px 6px #7225b52b}
 [data-ft-view=cards] .ft-deck-controls{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 0 10px}
 .ft-deck-zoom{display:flex;gap:3px;padding:3px;border-radius:999px;background:#f3eef8;min-width:0}
 .ft-deck-zoom button{min-height:38px;padding:8px 10px;border:0;border-radius:999px;background:transparent;color:#887294;font:700 11px Montserrat,system-ui;white-space:nowrap;cursor:pointer}
 .ft-deck-zoom button[aria-pressed=true]{background:white;color:#6b2889;box-shadow:0 2px 7px #3b1a5815}
 .ft-deck-count{font:700 11px Montserrat,system-ui;color:#856b96;white-space:nowrap}
 [data-ft-view=cards] [data-ft-schedule]{height:var(--ft-deck-height,calc(100svh - 200px));scroll-snap-type:both mandatory;scroll-padding:0;overscroll-behavior:contain;scrollbar-width:none;overflow:auto!important;padding-bottom:0!important}
 [data-ft-view=cards] [data-ft-schedule]::-webkit-scrollbar{display:none}
 [data-ft-view=cards] [data-ft-grid]{display:grid!important;grid-template-columns:repeat(var(--ft-deck-columns),calc(var(--ft-deck-width,100vw) - 32px))!important;grid-template-rows:repeat(var(--ft-room-count),36px calc(var(--ft-room-page,400px) - 60px))!important;align-items:stretch;gap:12px!important;width:max-content!important;min-width:0!important;padding:0 32px 60px 0;box-sizing:content-box}
 [data-ft-view=cards] .ft-deck-room{display:block;position:sticky;left:0;scroll-snap-align:start none;scroll-snap-stop:always;grid-column:1 / -1;grid-row:var(--ft-room-row);width:var(--ft-deck-width,calc(100vw - 32px));height:36px;box-sizing:border-box;margin:0;padding:8px 12px;border-radius:12px;background:#f5eef9;color:#70488a;font:800 14px Montserrat,system-ui}
 [data-ft-view=cards] [data-ft-deck-empty]{display:none!important}
 [data-ft-view=cards] [data-ft-slot]{position:relative;width:100%!important;grid-column:var(--ft-room-column)!important;grid-row:var(--ft-room-row)!important;scroll-snap-align:none start;scroll-snap-stop:always;height:100%;min-height:0!important}
 [data-ft-view=cards] [data-ft-slot] > .h-full{height:100%!important}
 [data-ft-view=cards] [data-ft-slot] .overflow-hidden.h-full{height:100%!important;display:flex;flex-direction:column;border-radius:24px!important;box-shadow:0 5px 16px #2b153414}
 [data-ft-view=cards] [data-ft-slot] h3{font-size:22px!important;line-height:1.3!important;letter-spacing:-.3px}
 [data-ft-view=cards] [data-ft-slot] .p-3{padding:16px!important;flex:1;min-height:0;overflow-y:auto}
 [data-ft-view=cards] [data-ft-slot] .text-xs{font-size:13px;line-height:1.5}
 [data-ft-view=cards] [data-ft-slot] .ft-room{margin-top:8px;font-size:12px}
 [data-ft-view=cards] [data-ft-slot] .ft-calendar{margin:12px 16px 16px;max-width:calc(100% - 32px);width:calc(100% - 32px);min-height:48px;font-size:13px}
 [data-ft-view=cards] [data-ft-slot] .overflow-hidden:has(.absolute.bottom-2.right-2) > .ft-calendar{margin-bottom:64px}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-grid]{grid-template-columns:repeat(var(--ft-deck-columns),calc((var(--ft-deck-width,100vw) - 44px)/2))!important}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot]{min-height:0}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] h3{font-size:16px!important}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .p-3{padding:12px!important}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .p-3 > :not(h3):not(.ft-room),[data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .ft-calendar,[data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .absolute.bottom-2.right-2,[data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .justify-end{display:none!important}
 [data-ft-view=cards][data-ft-zoom="2"] .ft-deck-open{display:block;position:absolute;inset:0;z-index:35;border:0;border-radius:24px;background:transparent;cursor:zoom-in;-webkit-tap-highlight-color:transparent}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-schedule]{height:auto;overflow:visible!important;scroll-snap-type:none}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-grid]{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-template-rows:none!important;gap:8px!important;width:100%!important;padding:4px 0;box-sizing:border-box}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot]{width:auto!important;min-height:112px!important;height:auto;scroll-snap-align:none;grid-row:var(--ft-overview-row)!important;grid-column:var(--ft-overview-column)!important}
 [data-ft-view=cards][data-ft-zoom=all] .ft-deck-room{grid-row:var(--ft-overview-row);position:static;width:100%}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .overflow-hidden.h-full{border-radius:14px!important;box-shadow:0 2px 7px #2b15340b}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .px-3.py-2{padding:5px!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .uppercase{font-size:8px!important;white-space:nowrap}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .justify-end{display:none!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .p-3{padding:8px!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] h3{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:11px!important;line-height:1.35!important;letter-spacing:0}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .p-3 > :not(h3):not(.ft-room),[data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .ft-calendar,[data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .absolute.bottom-2.right-2{display:none!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .ft-room{margin-top:5px;padding:2px 5px;font-size:9px}
 [data-ft-view=cards][data-ft-zoom=all] .ft-deck-open{display:block;position:absolute;inset:0;z-index:35;border:0;border-radius:14px;background:transparent;cursor:zoom-in;-webkit-tap-highlight-color:transparent}
 .ft-deck-open:focus-visible{outline:3px solid #a855f7;outline-offset:2px}
 [data-ft-view=cards] .ft-deck-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 0 14px}
 .ft-deck-footer button{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid #e8dcef;border-radius:50%;background:#faf6fd;color:#784b91;cursor:pointer}
 .ft-deck-footer button:disabled{opacity:.3;cursor:default}
 .ft-deck-footer span{font:11px/1.4 system-ui;color:#907b9d;text-align:center}
 [data-ft-view=cards][data-ft-zoom=all] .ft-deck-footer{display:none}
 [data-ft-schedule]:focus-visible{outline:2px solid #a855f7;outline-offset:3px}
}
`;
