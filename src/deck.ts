import {icon} from './icons.ts';
import {watchSchedule,refreshSchedule} from './observe.ts';
import {deckStyle} from './deck-style.ts';

type View='cards'|'grid';
type Zoom='1'|'2'|'all';
interface Room {name:string;slots:HTMLElement[];head:HTMLElement;}
interface Deck {root:HTMLElement;scroll:HTMLElement;slots:HTMLElement[];controls:HTMLElement;footer:HTMLElement;count:HTMLElement;caption:HTMLElement;previous:HTMLButtonElement;next:HTMLButtonElement;zoomButtons:Map<Zoom,HTMLButtonElement>;index:number;step:number;frame:boolean;day:string;roomSignature:string;columns:number;rooms:Room[];roomFor:Map<HTMLElement,number>;activeRoom:number;rowOffsets:number[];aligned:boolean;settleTimer:ReturnType<typeof setTimeout>|undefined;paneHeight:number;viewportWidth:number;layoutDirty:boolean;target:{room:number;index:number}|undefined;heads:Map<string,HTMLElement>;columnFor:Map<HTMLElement,number>;stop:()=>void;}
function preference(key:string,fallback:string):string {try{return localStorage.getItem(key)??fallback;}catch{return fallback;}}
function save(key:string,value:string):void {try{localStorage.setItem(key,value);}catch{/* Preferences are optional in restricted Safari contexts. */}}
export function startDeck():()=>void {
 const style=document.createElement('style');style.id='ft-deck-style';style.textContent=deckStyle;document.head.append(style);
 let view:View=preference('ft.schedule.view','cards')==='grid'?'grid':'cards';
 const stored=preference('ft.schedule.zoom','1');let zoom:Zoom=stored==='2'||stored==='all'?stored:'1';
 const media=matchMedia('(max-width:767px)'),decks=new Map<HTMLElement,Deck>();
 let main:HTMLElement|null=null,viewButtons:Map<View,HTMLButtonElement>=new Map();
 const size=()=>zoom==='2'?2:1;
 function chooseView(next:View){view=next;save('ft.schedule.view',view);for(const deck of decks.values())if(view==='cards'){deck.aligned=false;deck.layoutDirty=true;deck.target={room:deck.activeRoom,index:deck.index};}apply();if(view==='grid')for(const deck of decks.values())deck.scroll.scrollTo({left:0,top:0});}
 function chooseZoom(next:Zoom,deck?:Deck,index?:number,slot?:HTMLElement){if(deck&&index!==undefined){deck.index=index;deck.activeRoom=slot?deck.roomFor.get(slot)??0:deck.activeRoom;deck.aligned=false;}zoom=next;save('ft.schedule.zoom',zoom);for(const item of decks.values()){item.layoutDirty=true;clearTimeout(item.settleTimer);item.target=zoom==='all'?undefined:{room:item.activeRoom,index:item.index};}apply();}
 function currentRoom(deck:Deck):Room|undefined{return deck.rooms[deck.activeRoom];}
 function updateCounter(deck:Deck){const total=currentRoom(deck)?.slots.length??0,start=total?Math.min(deck.index+1,total):0,end=Math.min(deck.index+size(),total);deck.count.textContent=zoom==='all'?`${deck.slots.length} zajęć`:`${start}${end>start?`–${end}`:''} / ${total}`;deck.caption.textContent=`${currentRoom(deck)?.name??''} · W dół: następna sala`;deck.previous.disabled=deck.index===0;deck.next.disabled=deck.index+size()>=total;}
 function nearestRoom(deck:Deck):number{let best=0,distance=Infinity;deck.rowOffsets.forEach((offset,index)=>{const d=Math.abs(deck.scroll.scrollTop-offset);if(d<distance){distance=d;best=index;}});return best;}
 function measure(deck:Deck,restore:boolean){if(!media.matches||view!=='cards'||zoom==='all'){updateCounter(deck);return;}
 const width=deck.scroll.clientWidth,stickyHeight=main?.querySelector('[data-ft-sticky]')?.getBoundingClientRect().height??0,controlsHeight=deck.controls.getBoundingClientRect().height;
 let height=Math.max(320,Math.min(zoom==='2'?360:640,innerHeight-stickyHeight-controlsHeight-16));
 // Safari's browser chrome can resize by a few pixels during a gesture. Keep the page stable.
 if(width===deck.viewportWidth&&Math.abs(height-deck.paneHeight)<40)height=deck.paneHeight;
 const geometryChanged=width!==deck.viewportWidth||height!==deck.paneHeight;
 if(width!==deck.viewportWidth){deck.viewportWidth=width;deck.root.style.setProperty('--ft-deck-width',`${width}px`);}
 if(height!==deck.paneHeight){deck.paneHeight=height;deck.root.style.setProperty('--ft-room-page',`${height-48}px`);deck.scroll.style.setProperty('--ft-deck-height',`${height}px`);}
 const first=deck.slots.find(s=>deck.columnFor.get(s)===0),following=deck.slots.find(s=>deck.columnFor.get(s)===1);if(!first)return;
 const a=first.getBoundingClientRect(),b=following?.getBoundingClientRect();deck.step=b?Math.abs(b.left-a.left):a.width+12;
 const rootTop=deck.root.getBoundingClientRect().top;deck.rowOffsets=deck.rooms.map(room=>room.head.getBoundingClientRect().top-rootTop);
 deck.activeRoom=Math.max(0,Math.min(deck.activeRoom,deck.rooms.length-1));deck.index=Math.max(0,Math.min(deck.index,Math.max(0,(currentRoom(deck)?.slots.length??1)-size())));
 if(restore&&(geometryChanged||deck.layoutDirty||deck.target)){const target=deck.target??{room:deck.activeRoom,index:deck.index};const room=Math.max(0,Math.min(target.room,deck.rooms.length-1)),index=Math.min(target.index,Math.max(0,(deck.rooms[room]?.slots.length??1)-size()));deck.scroll.scrollTo({left:index*deck.step,top:deck.rowOffsets[room]??0});
 // An instant restore to the current position emits no scrollend.
 deck.target=undefined;
 }
 deck.layoutDirty=false;
 if(!deck.aligned){deck.aligned=true;const top=deck.scroll.getBoundingClientRect().top+scrollY-stickyHeight-controlsHeight;window.scrollTo({top:Math.max(0,top),behavior:'auto'});}
 updateCounter(deck);
 }
 function scheduleMeasure(deck:Deck,restore=false){if(deck.frame)return;deck.frame=true;requestAnimationFrame(()=>{deck.frame=false;measure(deck,restore);});}
 function navigate(deck:Deck,room:number,index:number){deck.target={room,index};requestAnimationFrame(()=>{measure(deck,false);const target=deck.target;if(!target)return;const row=Math.max(0,Math.min(target.room,deck.rooms.length-1)),column=Math.max(0,Math.min(target.index,Math.max(0,(deck.rooms[row]?.slots.length??1)-size())));deck.scroll.scrollTo({left:column*deck.step,top:deck.rowOffsets[row]??0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});}
 function move(deck:Deck,direction:number){const room=deck.target?.room??deck.activeRoom,index=deck.target?.index??deck.index;const target=Math.max(0,Math.min(Math.max(0,(deck.rooms[room]?.slots.length??1)-size()),index+direction*size()));navigate(deck,room,target);}
 function moveRoom(deck:Deck,direction:number){const room=Math.max(0,Math.min(deck.rooms.length-1,(deck.target?.room??deck.activeRoom)+direction));navigate(deck,room,deck.target?.index??deck.index);}
 function settle(deck:Deck){if(!media.matches||view!=='cards'||zoom==='all')return;deck.activeRoom=Math.max(0,Math.min(deck.rooms.length-1,deck.target?.room??nearestRoom(deck)));const maximum=Math.max(0,(currentRoom(deck)?.slots.length??1)-size());deck.index=Math.min(maximum,Math.max(0,deck.target?.index??Math.round(deck.scroll.scrollLeft/Math.max(1,deck.step))));const left=deck.index*deck.step,top=deck.rowOffsets[deck.activeRoom]??0;if(Math.abs(left-deck.scroll.scrollLeft)>1||Math.abs(top-deck.scroll.scrollTop)>1)deck.scroll.scrollTo({left,top,behavior:'auto'});else deck.target=undefined;updateCounter(deck);}
 function apply(restore=true){if(!main)return;main.dataset.ftView=view;main.dataset.ftZoom=zoom;for(const [key,button] of viewButtons)button.setAttribute('aria-pressed',String(key===view));for(const deck of decks.values()){for(const [key,button] of deck.zoomButtons)button.setAttribute('aria-pressed',String(key===zoom));if(media.matches&&view==='cards'){deck.scroll.setAttribute('tabindex','0');deck.scroll.setAttribute('role','region');deck.scroll.setAttribute('aria-label','Karty zajęć — sale w pionie, zajęcia w poziomie');}else{deck.scroll.removeAttribute('tabindex');deck.scroll.removeAttribute('role');deck.scroll.removeAttribute('aria-label');}updateCounter(deck);if(restore||deck.step<=1)scheduleMeasure(deck,true);}}
 function create(root:HTMLElement,scroll:HTMLElement):Deck {
 const controls=document.createElement('div');controls.className='ft-deck-controls';const group=document.createElement('div');group.className='ft-deck-zoom';group.setAttribute('role','group');group.setAttribute('aria-label','Rozmiar kart');
 const count=document.createElement('span');count.className='ft-deck-count';const zoomButtons=new Map<Zoom,HTMLButtonElement>();
 const footer=document.createElement('div');footer.className='ft-deck-footer';const previous=document.createElement('button'),next=document.createElement('button'),caption=document.createElement('span');
 for(const [button,label,drawing] of [[previous,'Poprzednie zajęcia','left'],[next,'Następne zajęcia','right']] as const){button.type='button';button.setAttribute('aria-label',label);button.append(icon(drawing));}
 const deck:Deck={root,scroll,slots:[],controls,footer,count,caption,previous,next,zoomButtons,index:0,step:1,frame:false,day:'',roomSignature:'',columns:0,rooms:[],roomFor:new Map(),activeRoom:0,rowOffsets:[],aligned:false,settleTimer:undefined,paneHeight:0,viewportWidth:0,layoutDirty:true,target:undefined,heads:new Map(),columnFor:new Map(),stop:()=>{}};
 for(const [key,text] of [['1','1 karta'],['2','2 karty'],['all','Wszystkie']] as const){const button=document.createElement('button');button.type='button';button.textContent=text;button.onclick=()=>chooseZoom(key);zoomButtons.set(key,button);group.append(button);}
 controls.append(group,count);footer.append(previous,caption,next);scroll.before(controls);scroll.after(footer);
 previous.onclick=()=>move(deck,-1);next.onclick=()=>move(deck,1);
 let scrollPending=false;const onScroll=()=>{if(!media.matches||view!=='cards'||zoom==='all')return;clearTimeout(deck.settleTimer);deck.settleTimer=setTimeout(()=>settle(deck),140);if(scrollPending)return;scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;const room=nearestRoom(deck),index=Math.max(0,Math.min((deck.rooms[room]?.slots.length??1)-1,Math.round(scroll.scrollLeft/Math.max(1,deck.step))));if(room!==deck.activeRoom||index!==deck.index){deck.activeRoom=room;deck.index=index;updateCounter(deck);}});};
 const onEnd=()=>settle(deck);
 const onKey=(e:KeyboardEvent)=>{if(e.target!==scroll||view!=='cards'||zoom==='all')return;if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowRight'||e.key==='ArrowLeft')move(deck,e.key==='ArrowRight'?1:-1);else moveRoom(deck,e.key==='ArrowDown'?1:-1);}};
 // The school's non-passive touchmove handler calls window.scrollBy + preventDefault.
 // Native pan-y handles room changes. Only deliberate sideways swipes page lessons.
 let start:Touch|undefined;
 const cancelSwipe=()=>{start=undefined;};
 const onTouchStart=(e:TouchEvent)=>{
   start=media.matches&&view==='cards'&&zoom!=='all'&&e.touches.length===1?e.touches[0]:undefined;
 };
 const onTouchMove=(e:TouchEvent)=>{
   if(media.matches&&view==='cards')e.stopImmediatePropagation();
   if(!start)return;
   const point=e.touches[0];
   if(e.touches.length!==1||Math.abs(point.clientY-start.clientY)>16&&
     Math.abs(point.clientY-start.clientY)>=Math.abs(point.clientX-start.clientX))cancelSwipe();
 };
 const onTouchEnd=(e:TouchEvent)=>{
   const origin=start;
   cancelSwipe();
   if(!origin||!media.matches||view!=='cards'||zoom==='all')return;
   const point=e.changedTouches[0];
   const dx=point.clientX-origin.clientX,dy=point.clientY-origin.clientY;
   if(Math.abs(dx)>=40&&Math.abs(dx)>1.5*Math.abs(dy))move(deck,dx<0?1:-1);
 };
 scroll.addEventListener('touchstart',onTouchStart,{passive:true,capture:true});
 scroll.addEventListener('touchend',onTouchEnd,{passive:true,capture:true});
 scroll.addEventListener('touchcancel',cancelSwipe,{passive:true,capture:true});
 const interrupt=()=>{deck.target=undefined;clearTimeout(deck.settleTimer);};scroll.addEventListener('pointerdown',interrupt,{passive:true});scroll.addEventListener('wheel',interrupt,{passive:true});
 scroll.addEventListener('touchmove',onTouchMove,{passive:true,capture:true});scroll.addEventListener('scroll',onScroll,{passive:true});scroll.addEventListener('scrollend',onEnd);scroll.addEventListener('keydown',onKey);
 const resizeObserver=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(()=>scheduleMeasure(deck,true));const sticky=main?.querySelector('[data-ft-sticky]');if(sticky)resizeObserver?.observe(sticky);
 deck.stop=()=>{
 scroll.removeEventListener('touchstart',onTouchStart,true);
 scroll.removeEventListener('touchend',onTouchEnd,true);
 scroll.removeEventListener('touchcancel',cancelSwipe,true);
 scroll.removeEventListener('pointerdown',interrupt);scroll.removeEventListener('wheel',interrupt);clearTimeout(deck.settleTimer);resizeObserver?.disconnect();scroll.removeEventListener('touchmove',onTouchMove,true);scroll.removeEventListener('scroll',onScroll);scroll.removeEventListener('scrollend',onEnd);scroll.removeEventListener('keydown',onKey);controls.remove();footer.remove();for(const head of deck.heads.values())head.remove();};return deck;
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
 if(changed){deck.layoutDirty=true;deck.target={room:0,index:0};deck.index=0;deck.activeRoom=0;deck.day=day;deck.slots=ordered;for(const child of root.children)if(child instanceof HTMLElement&&!child.classList.contains('ft-deck-room'))child.toggleAttribute('data-ft-deck-empty',!child.hasAttribute('data-ft-slot'));}
 const groups=new Map<string,HTMLElement[]>();for(const slot of ordered){const badge=slot.querySelector('.ft-room')?.textContent?.trim()??'';const room=/^Sala \d+$/.test(badge)?badge:'Pozostałe zajęcia';const items=groups.get(room)??[];items.push(slot);groups.set(room,items);}
 const rooms=[...groups.keys()].sort((a,b)=>{const x=Number(a.match(/\d+/)?.[0]??Infinity),y=Number(b.match(/\d+/)?.[0]??Infinity);return x-y;});
 const roomSignature=ordered.map(slot=>slot.querySelector('.ft-room')?.textContent??'').join('|');const groupChanged=roomSignature!==deck.roomSignature;if(groupChanged){deck.layoutDirty=true;deck.target={room:0,index:0};deck.roomSignature=roomSignature;deck.index=0;deck.activeRoom=0;}let overviewRow=1;deck.columns=Math.max(0,...[...groups.values()].map(items=>items.length));root.style.setProperty('--ft-deck-columns',String(Math.max(1,deck.columns)));deck.columnFor.clear();deck.roomFor.clear();deck.rooms=[];root.style.setProperty('--ft-room-count',String(Math.max(1,rooms.length)));
 for(const [key,head] of deck.heads)if(!groups.has(key)){head.remove();deck.heads.delete(key);}
 rooms.forEach((room,roomIndex)=>{const slots=groups.get(room)!;let head=deck!.heads.get(room);if(!head||!head.isConnected||head.parentElement!==root){head=document.createElement('h2');head.className='ft-deck-room';root.append(head);deck!.heads.set(room,head);}deck!.rooms.push({name:room,slots,head});head.style.removeProperty('transform');const label=`${room} · ${slots.length}`;if(head.textContent!==label)head.textContent=label;head.style.setProperty('--ft-room-row',String(roomIndex*2+1));head.style.setProperty('--ft-overview-row',String(overviewRow));
 slots.forEach((slot,column)=>{deck!.columnFor.set(slot,column);deck!.roomFor.set(slot,roomIndex);slot.style.setProperty('--ft-room-row',String(roomIndex*2+2));slot.style.setProperty('--ft-room-column',String(column+1));slot.style.setProperty('--ft-overview-row',String(overviewRow+1+Math.floor(column/3)));slot.style.setProperty('--ft-overview-column',String(column%3+1));let button=slot.querySelector<HTMLButtonElement>(':scope > .ft-deck-open');if(!button){button=document.createElement('button');button.type='button';button.className='ft-deck-open';slot.append(button);}button.setAttribute('aria-label',`Pokaż zajęcia: ${slot.querySelector('h3')?.textContent??''}`);button.onclick=e=>{e.preventDefault();e.stopPropagation();chooseZoom('1',deck,column,slot);};});overviewRow+=1+Math.ceil(slots.length/3);
 });
 deck.index=Math.max(0,Math.min(deck.index,deck.columns-1));

 }
 apply(false);
 // Finish rebuilding rows before a new scroll can be overwritten by a deferred restore.
 for(const deck of decks.values())if(deck.layoutDirty)measure(deck,true);
 }
 const stop=watchSchedule(scan);const resize=()=>{for(const deck of decks.values())scheduleMeasure(deck,true);};window.addEventListener('resize',resize,{passive:true});media.addEventListener('change',refreshSchedule);
 return ()=>{stop();window.removeEventListener('resize',resize);media.removeEventListener('change',refreshSchedule);for(const deck of decks.values())deck.stop();};
}
