import {buttonContent,icon} from './icons.ts';
import {days} from './parser.ts';
import {startDeck} from './deck.ts';
import {watchSchedule} from './observe.ts';

// Keep React's grid, column spans, touch handlers and DOM order intact.
export function startMobile():()=>void {
 const css=document.createElement('style');css.id='ft-mobile-style';css.textContent=`
.ft-mobile-tools{display:none}
@media(max-width:767px){
 [data-ft-mobile]{min-width:0}
 [data-ft-mobile] > nav{position:relative!important;top:auto!important;padding:8px 0!important;min-height:56px;background:linear-gradient(110deg,#3b2060,#1a2a4a)!important}
 [data-ft-hero]{padding:12px 16px 16px!important}
 [data-ft-hero] h1{font-size:26px!important;line-height:1.2!important;margin:0!important}
 [data-ft-hero] p{font-size:13px!important;margin:6px 0 0!important}
 [data-ft-promo]{display:none!important}
 [data-ft-mobile] [data-ft-sticky]{top:0!important;z-index:40}
 [data-ft-sticky] > .container{padding:8px 12px!important;display:flex!important;flex-direction:column;gap:8px!important}
 [data-ft-sticky] > .container > *{margin-top:0!important;margin-bottom:0!important}
 [data-ft-days]{display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px!important;overflow:visible!important;width:100%;padding-bottom:0!important}
 [data-ft-day]{position:relative;min-width:0!important;min-height:44px;padding:8px 0!important;border-radius:999px!important;white-space:normal!important;text-align:center;background:#f4f1f7!important;color:#6b6174!important;-webkit-tap-highlight-color:transparent;transition:none!important}
 [data-ft-day] > span{font-size:0!important}
 [data-ft-day] > div.absolute{display:none!important}
 [data-ft-day]::after{content:attr(data-ft-day);position:relative;z-index:2;font-size:13px;font-weight:700;color:inherit;pointer-events:none}
 [data-ft-day][data-ft-selected=true]{background:linear-gradient(135deg,#632697,#93266c)!important;color:#fff!important;box-shadow:0 3px 10px #7225b52b!important}
 .ft-mobile-tools{display:flex;align-items:center;gap:12px;width:100%}
 .ft-mobile-tools button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:120px;padding:8px 16px;border:1px solid #e8dcef;border-radius:999px;background:#f8f3fc;color:#69447d;font:700 12px Montserrat,system-ui;-webkit-tap-highlight-color:transparent}
 .ft-mobile-tools svg{width:16px;height:16px;flex-shrink:0}
 .ft-mobile-hint{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:1;font:11px system-ui;color:#887294}
 .ft-mobile-tools button[aria-expanded=true]{background:linear-gradient(110deg,#592082,#872771);border-color:transparent;color:white}
 .ft-mobile-tools button:focus-visible{outline:3px solid #a855f7}
 [data-ft-filters]{display:none!important;overflow:visible!important;flex-wrap:wrap;gap:8px!important;padding-bottom:0!important}
 [data-ft-filters-open] [data-ft-filters]{display:flex!important}
 [data-ft-filters] > *,[data-ft-filters] button{min-height:44px}
 [data-ft-schedule]{--ft-column-width:clamp(150px,43vw,180px);overflow-x:auto!important;overflow-y:hidden!important;max-width:100%;margin:0!important;padding:0 0 8px!important;touch-action:pan-x pan-y pinch-zoom!important;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#bca2ce #f5f0f8}
 [data-ft-grid]{display:grid!important;grid-template-columns:repeat(var(--ft-columns),var(--ft-column-width))!important;gap:8px!important;width:max-content;min-width:100%}
 [data-ft-slot]{min-width:0!important}
 [data-ft-slot] h3{font-size:15px!important;line-height:1.35!important;overflow-wrap:anywhere}
 [data-ft-slot] .ft-calendar{margin:8px;max-width:calc(100% - 16px);min-height:44px;padding:10px;font-size:11px;gap:6px}
 [data-ft-slot] .ft-calendar svg{width:16px;height:16px}
 [data-ft-slot] .ft-person{min-height:44px;white-space:normal;display:inline-flex;align-items:center;border-bottom:0;text-decoration:underline dotted;text-underline-offset:3px}
 [data-ft-slot] .overflow-hidden:has(.absolute.bottom-2.right-2) > .ft-calendar{margin-bottom:64px}
 [data-ft-slot] .snake-border{animation:none!important;filter:none!important}
 [data-ft-slot] [style*="shimmer"]{animation:none!important}
 body:has([data-ft-mobile]) #ai-chat-popup{display:none!important}
 [data-ft-dialog]{width:calc(100vw - 24px);max-height:calc(100dvh - 24px)!important;padding:20px!important}
 [data-ft-dialog] .ft-actions{display:grid;grid-template-columns:1fr}
 [data-ft-dialog] .ft-actions button{width:100%;font-size:14px}
}
`;document.head.append(css);
 let filtersOpen=false;
 const scan=()=>{
 const main=document.querySelector<HTMLElement>('main[aria-label^="Grafik zajęć"]');if(!main)return;
 main.dataset.ftMobile='';
 const buttons=[...main.querySelectorAll<HTMLButtonElement>('button')];
 const navigation=days.map(day=>buttons.find(b=>b.textContent?.trim()===day));
 const strip=navigation[0]?.parentElement;
 if(strip&&navigation.every(b=>b?.parentElement===strip)){
 strip.dataset.ftDays='';const short=['Pn','Wt','Śr','Cz','Pt','So','Nd'];navigation.forEach((b,i)=>{if(b){b.dataset.ftDay=short[i];const selected=String(b.classList.contains('bg-card'));b.dataset.ftSelected=selected;b.setAttribute('aria-label',days[i]);b.setAttribute('aria-pressed',selected);}});
 const sticky=strip.closest<HTMLElement>('div.sticky'),container=strip.parentElement;
 if(sticky&&container){sticky.dataset.ftSticky='';const filters=[...container.children].find(e=>e!==strip&&!e.classList.contains('ft-mobile-tools')) as HTMLElement|undefined;
 if(filters){filters.dataset.ftFilters='';filters.id='ft-mobile-filter-panel';}
 if(!container.querySelector('.ft-mobile-tools')){
 const tools=document.createElement('div');tools.className='ft-mobile-tools';
 const filterButton=document.createElement('button');filterButton.type='button';buttonContent(filterButton,'Filtry','filter');filterButton.setAttribute('aria-expanded',String(filtersOpen));filterButton.setAttribute('aria-controls','ft-mobile-filter-panel');filterButton.onclick=()=>{filtersOpen=!filtersOpen;sticky.toggleAttribute('data-ft-filters-open',filtersOpen);filterButton.setAttribute('aria-expanded',String(filtersOpen));};
 const hint=document.createElement('span');hint.className='ft-mobile-hint';hint.append('Przesuń grafik',icon('right'));tools.append(filterButton,hint);container.insertBefore(tools,filters??null);
 }
 sticky.toggleAttribute('data-ft-filters-open',filtersOpen);
 }
 }
 for(const child of main.children){if(child.tagName==='SECTION'&&child.querySelector('h1'))(child as HTMLElement).dataset.ftHero='';if(child.textContent?.includes('Nie musisz mieć pary!')&&child.textContent.includes('Wystarczy przyjść!')&&child.tagName!=='FOOTER')(child as HTMLElement).dataset.ftPromo='';}
 for(const h of main.querySelectorAll('h3')){
 const card=h.closest<HTMLElement>('div.h-full.rounded-xl.overflow-hidden');if(!card)continue;
 const scroll=card.closest<HTMLElement>('div.overflow-x-auto');if(!scroll)continue;
 const root=scroll.firstElementChild;if(!(root instanceof HTMLElement)||!root.classList.contains('grid'))continue;
 const count=root.style.gridTemplateColumns.match(/^repeat\(\s*(\d+)\s*,/);if(!count)continue;
 root.dataset.ftGrid='';scroll.dataset.ftSchedule='';if(root.style.getPropertyValue('--ft-columns')!==count[1])root.style.setProperty('--ft-columns',count[1]);
 let slot:HTMLElement=card;while(slot.parentElement&&slot.parentElement!==root)slot=slot.parentElement;
 if(slot.parentElement===root)slot.dataset.ftSlot='';
 }
 };
 const stop=watchSchedule(scan),stopDeck=startDeck();return ()=>{stop();stopDeck();};
}
