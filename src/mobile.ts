import {buttonContent} from './icons.ts';
import {days} from './parser.ts';

// Annotate existing React nodes rather than moving or cloning them: native actions keep working.
export function startMobile():MutationObserver {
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
 [data-ft-day]{min-width:0!important;min-height:44px;padding:8px 0!important;white-space:normal!important;text-align:center}
 [data-ft-day] > span{font-size:0!important}
 [data-ft-day]::after{content:attr(data-ft-day);position:relative;z-index:1;font-size:13px;font-weight:700}
 .ft-mobile-tools{display:flex;gap:8px;width:100%}
 .ft-mobile-tools button{flex:1;min-height:44px;border:1px solid hsl(var(--border));display:flex;align-items:center;justify-content:center;gap:7px;border-radius:999px;background:#f8f3fc;color:#69447d;font:700 12px Montserrat,system-ui;padding:8px 12px;border-color:#e8dcef}
 .ft-mobile-tools button svg{width:16px;height:16px;flex-shrink:0}
 .ft-mobile-tools button[aria-expanded=true]{background:linear-gradient(110deg,#592082,#872771);border-color:transparent;color:white}
 [data-ft-day]{border-radius:999px!important}
 [data-ft-day].bg-card{background:linear-gradient(135deg,#632697,#93266c)!important;color:white!important;box-shadow:0 3px 10px #7225b52b!important}
 .ft-mobile-tools button:focus-visible{outline:3px solid #a855f7}
 [data-ft-filters]{display:none!important;overflow:visible!important;flex-wrap:wrap;gap:8px!important;padding-bottom:0!important}
 [data-ft-filters-open] [data-ft-filters]{display:flex!important}
 [data-ft-filters] > *{min-height:44px}
 [data-ft-filters] button{min-height:44px}
 [data-ft-mode="list"] [data-ft-schedule]{overflow:visible!important;margin:0!important;padding:0!important;touch-action:pan-y!important}
 [data-ft-mode="list"] [data-ft-list]{display:flex!important;flex-direction:column!important;gap:12px!important;min-width:0!important;width:100%!important}
 [data-ft-mode="list"] [data-ft-row]{display:contents!important}
 [data-ft-mode="list"] [data-ft-empty]{display:none!important}
 [data-ft-mode="list"] [data-ft-slot]{order:var(--ft-time,9999);grid-column:auto!important;width:100%!important;min-width:0!important;margin:0!important}
 [data-ft-mode="list"] [data-ft-slot] .h-full{height:auto!important}
 [data-ft-mode="list"] [data-ft-slot] h3{font-size:17px!important;line-height:1.35!important;overflow-wrap:anywhere}
 [data-ft-mode="list"] [data-ft-slot] .text-xs{font-size:13px;line-height:1.45}
 [data-ft-mode="list"] [data-ft-slot] .ft-calendar{margin:8px 12px 12px;width:calc(100% - 24px);max-width:calc(100% - 24px);font-size:14px;min-height:44px}
 [data-ft-mode="list"] [data-ft-slot] .ft-person{min-height:44px;white-space:normal;display:inline-flex;align-items:center;border-bottom:0;text-decoration:underline dotted;text-underline-offset:3px}
 [data-ft-mode="list"] [data-ft-slot] .overflow-hidden:has(.absolute.bottom-2.right-2) > .ft-calendar{margin-bottom:64px}
 [data-ft-mobile] ~ footer{overflow-wrap:anywhere}
 body:has([data-ft-mobile]) #ai-chat-popup{display:none!important}
 [data-ft-dialog]{width:calc(100vw - 24px);max-height:calc(100dvh - 24px)!important;padding:20px!important}
 [data-ft-dialog] .ft-actions{display:grid;grid-template-columns:1fr}
 [data-ft-dialog] .ft-actions button{width:100%;font-size:14px}
}
`;document.head.append(css);
 let mode:'list'|'grid'='list',filtersOpen=false;
 const scan=()=>{
 const main=document.querySelector<HTMLElement>('main[aria-label^="Grafik zajęć"]');if(!main)return;
 main.dataset.ftMobile='';main.dataset.ftMode=mode;
 const navigation=days.map(day=>[...main.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.textContent?.trim()===day));
 const strip=navigation[0]?.parentElement;
 if(strip&&navigation.every(b=>b?.parentElement===strip)){
 strip.dataset.ftDays='';const short=['Pn','Wt','Śr','Cz','Pt','So','Nd'];navigation.forEach((b,i)=>{if(b){b.dataset.ftDay=short[i];b.setAttribute('aria-label',days[i]);}});
 const sticky=strip.closest<HTMLElement>('div.sticky'),container=strip.parentElement;
 if(sticky&&container){sticky.dataset.ftSticky='';const filters=[...container.children].find(e=>e!==strip&&!e.classList.contains('ft-mobile-tools')) as HTMLElement|undefined;
 if(filters){filters.dataset.ftFilters='';filters.id='ft-mobile-filter-panel';}
 if(!container.querySelector('.ft-mobile-tools')){
 const tools=document.createElement('div');tools.className='ft-mobile-tools';
 const filterButton=document.createElement('button');filterButton.type='button';buttonContent(filterButton,'Filtry','filter');filterButton.setAttribute('aria-expanded',String(filtersOpen));filterButton.setAttribute('aria-controls','ft-mobile-filter-panel');filterButton.onclick=()=>{filtersOpen=!filtersOpen;sticky.toggleAttribute('data-ft-filters-open',filtersOpen);filterButton.setAttribute('aria-expanded',String(filtersOpen));};
 const viewButton=document.createElement('button');viewButton.type='button';buttonContent(viewButton,mode==='list'?'Oryginalna siatka':'Lista zajęć',mode==='list'?'grid':'list');viewButton.onclick=()=>{mode=mode==='list'?'grid':'list';main.dataset.ftMode=mode;buttonContent(viewButton,mode==='list'?'Oryginalna siatka':'Lista zajęć',mode==='list'?'grid':'list');};
 tools.append(filterButton,viewButton);container.insertBefore(tools,filters??null);
 }
 sticky.toggleAttribute('data-ft-filters-open',filtersOpen);
 }
 }
 for(const child of main.children){if(child.tagName==='SECTION'&&child.querySelector('h1'))(child as HTMLElement).dataset.ftHero='';if(child.textContent?.includes('Nie musisz mieć pary!')&&child.textContent.includes('Wystarczy przyjść!')&&child.tagName!=='FOOTER')(child as HTMLElement).dataset.ftPromo='';}
 const groups=new Map<HTMLElement,HTMLElement>();
 for(const h of main.querySelectorAll('h3')){
 const card=h.closest<HTMLElement>('div.h-full.rounded-xl.overflow-hidden');if(!card)continue;
 const scroll=card.closest<HTMLElement>('div.overflow-x-auto');if(!scroll)continue;
 const root=scroll.firstElementChild;if(!(root instanceof HTMLElement)||!root.classList.contains('grid'))continue;
 const grid=card.closest<HTMLElement>('div.grid');if(!grid)continue;
 let slot:HTMLElement=card;while(slot.parentElement&&slot.parentElement!==grid)slot=slot.parentElement;
 if(slot.parentElement!==grid)continue;
 slot.dataset.ftSlot='';const time=card.querySelector('span.uppercase')?.textContent?.match(/^(\d{2}):(\d{2})/);slot.style.setProperty('--ft-time',time?String(Number(time[1])*60+Number(time[2])):'9999');groups.set(root,scroll);
 }
 for(const [root,scroll] of groups){scroll.dataset.ftSchedule='';root.dataset.ftList='';for(const grid of [root,...root.querySelectorAll<HTMLElement>('div.grid')]){if(grid!==root)grid.dataset.ftRow='';for(const child of grid.children){if(!(child instanceof HTMLElement))continue;if(!child.hasAttribute('data-ft-slot')&&!child.querySelector('[data-ft-slot]'))child.dataset.ftEmpty='';else delete child.dataset.ftEmpty;}}}
 };
 let pending=false;const observer=new MutationObserver(records=>{if(records.every(r=>r.target instanceof Element&&r.target.closest('[data-ft-dialog],[data-ft-profile]')))return;if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;scan();});}});observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});scan();return observer;
}
