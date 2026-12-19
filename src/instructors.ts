import {watchSchedule} from './observe.ts';
import snapshot from './data/instructors.json' with {type:'json'};
export interface Profile {name:string;bio:string;photo:string;styles:string[];}
export function normalizedName(name:string):string{return name.normalize('NFC').replace(/[„”“]/g,'"').replace(/\s+/g,' ').trim();}
export function profileMap(employees:unknown=[]):Map<string,Profile>{
 const map=new Map((snapshot.profiles as Profile[]).map(p=>[normalizedName(p.name),{...p}]));
 if(Array.isArray(employees))for(const e of employees){if(!e||typeof e.name!=='string')continue;const p=map.get(normalizedName(e.name));if(p&&(typeof e.bio==='string'||e.bio===null))p.bio=e.bio??'';}
 return map;
}
export function startProfiles(employees:unknown=[]):{update:(employees:unknown)=>void;disconnect:()=>void} {
 const profiles=profileMap(employees),signatures=new WeakMap<HTMLElement,string>();
 const style=document.createElement('style');style.textContent=`.ft-person{display:inline;padding:4px 0;min-height:32px;font:inherit;color:inherit;background:none;border:0;border-bottom:1px dotted currentColor;cursor:pointer;text-align:inherit}.ft-person:focus-visible{outline:2px solid #a855f7;outline-offset:3px}[data-ft-profile]{position:fixed;z-index:2147483647;width:340px;max-width:calc(100vw - 24px);max-height:min(480px,75vh);overflow:auto;box-sizing:border-box;padding:18px;border:1px solid #b87df5;border-radius:16px;background:#1c1928;color:#faf7ff;box-shadow:0 12px 40px #0006;font:14px/1.5 system-ui}[data-ft-profile] h2{margin:0 30px 12px 0;font-size:18px;color:inherit}[data-ft-profile] img{width:88px;height:88px;object-fit:cover;border-radius:50%;float:left;margin:0 14px 8px 0}[data-ft-profile] p{margin:8px 0;white-space:pre-line}[data-ft-profile] a{color:#dfbaff;text-decoration:underline}[data-ft-profile] button{position:absolute;right:8px;top:6px;min-width:36px;min-height:36px;color:inherit;background:transparent;border:0;font:24px system-ui;cursor:pointer}[data-ft-profile] footer{clear:both;padding-top:10px;font-size:12px}@media(pointer:coarse){.ft-person{min-height:44px}[data-ft-profile]{width:calc(100vw - 24px);max-height:70vh}}`;
 document.head.append(style);
 let restoring=false;let panel:HTMLElement|undefined,anchor:HTMLButtonElement|undefined,timer:ReturnType<typeof setTimeout>|undefined;
 const cancel=()=>{clearTimeout(timer);};
 const close=(focus=false)=>{cancel();panel?.remove();panel=undefined;anchor?.setAttribute('aria-expanded','false');const previous=anchor;anchor=undefined;if(focus){restoring=true;previous?.focus();restoring=false;}};
 const scheduleClose=()=>{cancel();timer=setTimeout(()=>{if(!panel?.contains(document.activeElement))close();},200);};
 function open(button:HTMLButtonElement,profile:Profile){cancel();if(anchor===button&&panel)return;close();anchor=button;button.setAttribute('aria-expanded','true');panel=document.createElement('aside');panel.dataset.ftProfile='';panel.id='ft-instructor-profile';panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','ft-profile-heading');
 const title=document.createElement('h2');title.id='ft-profile-heading';title.textContent=profile.name;
 const image=document.createElement('img');image.src=profile.photo;image.alt=profile.name;image.referrerPolicy='no-referrer';image.onerror=()=>image.remove();
 const styles=document.createElement('p');styles.textContent=profile.styles.join(' · ');
 const bio=document.createElement('p');bio.textContent=profile.bio||'Opis instruktora nie jest jeszcze dostępny na stronie szkoły.';
 const footer=document.createElement('footer'),link=document.createElement('a');link.href=snapshot.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Poznaj nas — Forum Tańca';footer.append(link);
 const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='×';dismiss.setAttribute('aria-label','Zamknij profil');dismiss.onclick=()=>close(true);
 panel.append(dismiss,title,image,styles,bio,footer);panel.onpointerenter=cancel;panel.onpointerleave=scheduleClose;panel.addEventListener('focusin',cancel);panel.addEventListener('focusout',scheduleClose);document.body.append(panel);
 position();
 }
 function position(){if(!anchor||!panel)return;const box=anchor.getBoundingClientRect(),below=Math.max(0,innerHeight-box.bottom-20),above=Math.max(0,box.top-20);const maxHeight=Math.min(480,innerHeight*.7,Math.max(below,above));panel.style.maxHeight=`${maxHeight}px`;const bounds=panel.getBoundingClientRect();panel.style.left=`${Math.max(12,Math.min(box.left,innerWidth-bounds.width-12))}px`;panel.style.top=`${bounds.height<=below?box.bottom+8:Math.max(12,box.top-bounds.height-8)}px`;
 }

 function scan(){if(anchor&&!anchor.isConnected)close();const schedule=document.querySelector('main[aria-label^="Grafik zajęć"]');if(!schedule)return;for(const h of schedule.querySelectorAll('h3')){const card=h.closest('div.h-full.rounded-xl.overflow-hidden');if(!card)continue;const span=h.parentElement?.querySelector<HTMLElement>('svg.lucide-users')?.parentElement?.querySelector<HTMLElement>('span');if(!span)continue;const text=span.textContent??'';if(signatures.get(span)===text)continue;signatures.set(span,text);
 const parts=text.split(/(\s+&\s+)/);if(!parts.some(part=>profiles.has(normalizedName(part))))continue;
 const nodes=parts.map(part=>{const profile=profiles.get(normalizedName(part));if(!profile)return document.createTextNode(part);const button=document.createElement('button');button.type='button';button.className='ft-person';button.textContent=part;button.setAttribute('aria-label',`Poznaj instruktora: ${profile.name}`);button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','ft-instructor-profile');button.onpointerenter=e=>{if(e.pointerType==='mouse')open(button,profile);};button.onpointerleave=scheduleClose;button.onfocus=()=>{if(!restoring)open(button,profile);};button.onblur=scheduleClose;button.onclick=e=>{e.preventDefault();e.stopPropagation();open(button,profile);};return button;});span.replaceChildren(...nodes);
 }}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel){e.preventDefault();close(true);}});
 document.addEventListener('pointerdown',e=>{if(panel&&e.target instanceof Node&&!panel.contains(e.target)&&!anchor?.contains(e.target))close();});
 let positionPending=false;const queuePosition=()=>{if(!panel||positionPending)return;positionPending=true;requestAnimationFrame(()=>{positionPending=false;position();});};window.addEventListener('resize',queuePosition);document.addEventListener('scroll',queuePosition,{passive:true,capture:true});
 const disconnect=watchSchedule(scan);return {disconnect,update:next=>{for(const [key,profile] of profileMap(next)){const existing=profiles.get(key);if(existing)Object.assign(existing,profile);}}};
}
