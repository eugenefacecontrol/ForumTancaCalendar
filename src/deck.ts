import {icon} from './icons.ts';
import {watchSchedule,refreshSchedule} from './observe.ts';
import {deckStyle} from './deck-style.ts';

type View='cards'|'grid';
type Zoom='1'|'2'|'all';
interface Deck {root:HTMLElement;scroll:HTMLElement;slots:HTMLElement[];controls:HTMLElement;footer:HTMLElement;count:HTMLElement;caption:HTMLElement;previous:HTMLButtonElement;next:HTMLButtonElement;zoomButtons:Map<Zoom,HTMLButtonElement>;index:number;step:number;frame:boolean;day:string;roomSignature:string;columns:number;heads:Map<string,HTMLElement>;columnFor:Map<HTMLElement,number>;stop:()=>void;}
function preference(key:string,fallback:string):string {try{return localStorage.getItem(key)??fallback;}catch{return fallback;}}
function save(key:string,value:string):void {try{localStorage.setItem(key,value);}catch{/* Preferences are optional in restricted Safari contexts. */}}
export function startDeck():()=>void {
 const style=document.createElement('style');style.id='ft-deck-style';style.textContent=deckStyle;document.head.append(style);
 let view:View=preference('ft.schedule.view','cards')==='grid'?'grid':'cards';
 const stored=preference('ft.schedule.zoom','1');let zoom:Zoom=stored==='2'||stored==='all'?stored:'1';
 const media=matchMedia('(max-width:767px)'),decks=new Map<HTMLElement,Deck>();
 let main:HTMLElement|null=null,viewButtons:Map<View,HTMLButtonElement>=new Map();
 const size=()=>zoom==='2'?2:1;
 function chooseView(next:View){view=next;save('ft.schedule.view',view);apply();if(view==='grid')for(const deck of decks.values())deck.scroll.scrollLeft=0;}
 function chooseZoom(next:Zoom,deck?:Deck,index?:number,slot?:HTMLElement){if(deck&&index!==undefined)deck.index=index;zoom=next;save('ft.schedule.zoom',zoom);apply();if(deck&&index!==undefined)requestAnimationFrame(()=>{const target=slot??deck.scroll;target.style.scrollMarginTop=`${(main?.querySelector('[data-ft-sticky]')?.getBoundingClientRect().height??0)+60}px`;target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});}
 function updateCounter(deck:Deck){const total=deck.columns,start=total?Math.min(deck.index+1,total):0,end=Math.min(deck.index+size(),total);deck.count.textContent=zoom==='all'?`${deck.slots.length} zajęć`:`${start}${end>start?`–${end}`:''} / ${total}`;deck.caption.textContent='Przesuń w bok · przewiń w dół do kolejnej sali';deck.previous.disabled=deck.index===0;deck.next.disabled=deck.index+size()>=total;}
 function pinHeaders(deck:Deck){const offset=view==='cards'&&zoom!=='all'?deck.scroll.scrollLeft:0;for(const head of deck.heads.values())head.style.transform=`translateX(${offset}px)`;}
 function measure(deck:Deck,restore:boolean){if(!media.matches||view!=='cards'||zoom==='all'){updateCounter(deck);return;}const first=deck.slots.find(s=>deck.columnFor.get(s)===0),following=deck.slots.find(s=>deck.columnFor.get(s)===1);if(!first)return;
 const a=first.getBoundingClientRect(),b=following?.getBoundingClientRect();deck.step=b?Math.abs(b.left-a.left):a.width+12;
 if(restore)deck.scroll.scrollLeft=deck.index*deck.step;pinHeaders(deck);updateCounter(deck);
 }
 function scheduleMeasure(deck:Deck,restore=false){if(deck.frame)return;deck.frame=true;requestAnimationFrame(()=>{deck.frame=false;measure(deck,restore);});}
 function move(deck:Deck,direction:number){const target=Math.max(0,Math.min(deck.columns-1,deck.index+direction*size()));requestAnimationFrame(()=>{measure(deck,false);deck.scroll.scrollTo({left:target*deck.step,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});}
 function apply(restore=true){if(!main)return;main.dataset.ftView=view;main.dataset.ftZoom=zoom;for(const [key,button] of viewButtons)button.setAttribute('aria-pressed',String(key===view));for(const deck of decks.values()){for(const [key,button] of deck.zoomButtons)button.setAttribute('aria-pressed',String(key===zoom));if(media.matches&&view==='cards'){deck.scroll.setAttribute('tabindex','0');deck.scroll.setAttribute('role','region');deck.scroll.setAttribute('aria-label','Karty zajęć');}else{deck.scroll.removeAttribute('tabindex');deck.scroll.removeAttribute('role');deck.scroll.removeAttribute('aria-label');}pinHeaders(deck);updateCounter(deck);if(restore||deck.step<=1)scheduleMeasure(deck,true);}}
 function create(root:HTMLElement,scroll:HTMLElement):Deck {
 const controls=document.createElement('div');controls.className='ft-deck-controls';const group=document.createElement('div');group.className='ft-deck-zoom';group.setAttribute('role','group');group.setAttribute('aria-label','Rozmiar kart');
 const count=document.createElement('span');count.className='ft-deck-count';const zoomButtons=new Map<Zoom,HTMLButtonElement>();
 const footer=document.createElement('div');footer.className='ft-deck-footer';const previous=document.createElement('button'),next=document.createElement('button'),caption=document.createElement('span');
 for(const [button,label,drawing] of [[previous,'Poprzednie zajęcia','left'],[next,'Następne zajęcia','right']] as const){button.type='button';button.setAttribute('aria-label',label);button.append(icon(drawing));}
 const deck:Deck={root,scroll,slots:[],controls,footer,count,caption,previous,next,zoomButtons,index:0,step:1,frame:false,day:'',roomSignature:'',columns:0,heads:new Map(),columnFor:new Map(),stop:()=>{}};
 for(const [key,text] of [['1','1 karta'],['2','2 karty'],['all','Wszystkie']] as const){const button=document.createElement('button');button.type='button';button.textContent=text;button.onclick=()=>chooseZoom(key);zoomButtons.set(key,button);group.append(button);}
 controls.append(group,count);footer.append(previous,caption,next);scroll.before(controls);scroll.after(footer);
 previous.onclick=()=>move(deck,-1);next.onclick=()=>move(deck,1);
 let scrollPending=false;const onScroll=()=>{if(scrollPending||!media.matches||view!=='cards'||zoom==='all')return;scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;pinHeaders(deck);const index=Math.round(scroll.scrollLeft/Math.max(1,deck.step));if(index!==deck.index){deck.index=Math.max(0,Math.min(deck.columns-1,index));updateCounter(deck);}});};
 const onKey=(e:KeyboardEvent)=>{if(e.target!==scroll||view!=='cards'||zoom==='all')return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(deck,e.key==='ArrowRight'?1:-1);}};
 scroll.addEventListener('scroll',onScroll,{passive:true});scroll.addEventListener('keydown',onKey);
 deck.stop=()=>{scroll.removeEventListener('scroll',onScroll);scroll.removeEventListener('keydown',onKey);controls.remove();footer.remove();for(const head of deck.heads.values())head.remove();};return deck;
 }
 function scan(){
 main=document.querySelector<HTMLElement>('main[aria-label^="Grafik zajęć"]');
 for(const [root,deck] of decks)if(!root.isConnected||!main?.contains(root)){deck.stop();decks.delete(root);}
 if(!main)return;
 const tools=main.querySelector('.ft-mobile-tools');if(tools&&!tools.querySelector('.ft-view-switch')){
 const group=document.createElement('div');group.className='ft-view-switch';group.setAttribute('role','group');group.setAttribute('aria-label','Widok grafiku');viewButtons=new Map();for(const [key,text] of [['cards','Karty'],['grid','Siatka']] as const){const button=document.createElement('button');button.type='button';button.textContent=text;button.onclick=()=>chooseView(key);group.append(button);viewButtons.set(key,button);}tools.append(group);
 }
 const day=main.querySelector('[data-ft-selected=true]')?.getAttribute('aria-label')??'';
 for(const root of main.querySelectorAll<HTMLElement>('[data-ft-grid]')){
 const scroll=root.closest<HTMLElement>('[data-ft-schedule]');if(!scroll)continue;
 let deck=decks.get(root);if(!deck){deck=create(root,scroll);decks.set(root,deck);}
 const ordered=[...root.querySelectorAll<HTMLElement>(':scope > [data-ft-slot]')].map((slot,index)=>{const text=slot.querySelector('span.uppercase')?.textContent??'',match=text.match(/^(\d{2}):(\d{2})/);return {slot,index,time:match?Number(match[1])*60+Number(match[2]):9999};}).sort((a,b)=>a.time-b.time||a.index-b.index).map(e=>e.slot);
 const changed=deck.day!==day||deck.slots.length!==ordered.length||ordered.some((slot,i)=>slot!==deck!.slots[i]);
 if(changed){deck.index=0;deck.day=day;deck.slots=ordered;for(const child of root.children)if(child instanceof HTMLElement&&!child.classList.contains('ft-deck-room'))child.toggleAttribute('data-ft-deck-empty',!child.hasAttribute('data-ft-slot'));}
 const groups=new Map<string,HTMLElement[]>();for(const slot of ordered){const badge=slot.querySelector('.ft-room')?.textContent?.trim()??'';const room=/^Sala \d+$/.test(badge)?badge:'Pozostałe zajęcia';const items=groups.get(room)??[];items.push(slot);groups.set(room,items);}
 const rooms=[...groups.keys()].sort((a,b)=>{const x=Number(a.match(/\d+/)?.[0]??Infinity),y=Number(b.match(/\d+/)?.[0]??Infinity);return x-y;});
 const roomSignature=ordered.map(slot=>slot.querySelector('.ft-room')?.textContent??'').join('|');const groupChanged=roomSignature!==deck.roomSignature;if(groupChanged){deck.roomSignature=roomSignature;deck.index=0;}let overviewRow=1;deck.columns=Math.max(0,...[...groups.values()].map(items=>items.length));root.style.setProperty('--ft-deck-columns',String(Math.max(1,deck.columns)));deck.columnFor.clear();
 for(const [key,head] of deck.heads)if(!groups.has(key)){head.remove();deck.heads.delete(key);}
 rooms.forEach((room,roomIndex)=>{const slots=groups.get(room)!;let head=deck!.heads.get(room);if(!head||!head.isConnected||head.parentElement!==root){head=document.createElement('h2');head.className='ft-deck-room';root.append(head);deck!.heads.set(room,head);}const label=`${room} · ${slots.length}`;if(head.textContent!==label)head.textContent=label;head.style.setProperty('--ft-room-row',String(roomIndex*2+1));head.style.setProperty('--ft-overview-row',String(overviewRow));
 slots.forEach((slot,column)=>{deck!.columnFor.set(slot,column);slot.style.setProperty('--ft-room-row',String(roomIndex*2+2));slot.style.setProperty('--ft-room-column',String(column+1));slot.style.setProperty('--ft-overview-row',String(overviewRow+1+Math.floor(column/3)));slot.style.setProperty('--ft-overview-column',String(column%3+1));let button=slot.querySelector<HTMLButtonElement>(':scope > .ft-deck-open');if(!button){button=document.createElement('button');button.type='button';button.className='ft-deck-open';slot.append(button);}button.setAttribute('aria-label',`Pokaż zajęcia: ${slot.querySelector('h3')?.textContent??''}`);button.onclick=e=>{e.preventDefault();e.stopPropagation();chooseZoom('1',deck,column,slot);};});overviewRow+=1+Math.ceil(slots.length/3);
 });
 deck.index=Math.max(0,Math.min(deck.index,deck.columns-1));if(changed||groupChanged||deck.step<=1)scheduleMeasure(deck,true);

 }
 apply(false);
 }
 const stop=watchSchedule(scan);const resize=()=>{for(const deck of decks.values())scheduleMeasure(deck,true);};window.addEventListener('resize',resize,{passive:true});media.addEventListener('change',refreshSchedule);
 return ()=>{stop();window.removeEventListener('resize',resize);media.removeEventListener('change',refreshSchedule);for(const deck of decks.values())deck.stop();};
}
