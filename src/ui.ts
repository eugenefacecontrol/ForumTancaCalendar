import {parse,type Enrichment,type Lesson} from './parser.ts';
import {ics} from './ics.ts';
import {googleUrl} from './google.ts';
import {apple,calendarFile,download} from './platform.ts';
import {shiftDate} from './event.ts';
export function dateInCurrentWeek(weekday:number,today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())):string {const current=(new Date(`${today}T12:00:00Z`).getUTCDay()+6)%7;return shiftDate(today,weekday-current);}
function show(lesson:Lesson):void {
 document.querySelector('[data-ft-dialog]')?.remove();const dialog=document.createElement('dialog');dialog.dataset.ftDialog='';
 const heading=document.createElement('h2');heading.textContent=lesson.event.title;
 const label=document.createElement('label');label.textContent='Data zajęć (Europe/Warsaw) ';
 const date=document.createElement('input');date.type='date';date.required=true;date.value=dateInCurrentWeek(lesson.weekday);label.append(date);
 const datePreview=document.createElement('p');datePreview.dataset.ftDate='';
 const updateDate=()=>{datePreview.textContent=date.value?new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(`${date.value}T12:00:00Z`)):'Wybierz datę';};date.oninput=updateDate;updateDate();
 const options=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Zmień datę';
 const weeks=document.createElement('div');weeks.className='ft-actions';options.append(summary,label,weeks);
 const note=document.createElement('p');note.textContent='Data na podstawie dnia tygodnia (Europe/Warsaw).';
 const status=document.createElement('p');status.setAttribute('role','status');
 const buttons=document.createElement('div');buttons.className='ft-actions';
 function action(text:string,fn:()=>void|Promise<void>,target=buttons){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=async()=>{try{await fn();}catch(e){if(e instanceof Error&&e.name==='AbortError')return;status.textContent=e instanceof Error?e.message:'Nie udało się otworzyć kalendarza. Pobierz ICS lub wybierz Google Calendar.';}};target.append(b);}
 function event(){if(!date.value)throw new Error('Wybierz datę.');return {...lesson.event,date:date.value};}
 action('← Poprzedni tydzień',()=>{date.value=shiftDate(date.value,-7);updateDate();},weeks);action('Następny tydzień →',()=>{date.value=shiftDate(date.value,7);updateDate();},weeks);
 action('Add to Apple Calendar (.ics)',async()=>{const result=await apple(calendarFile(ics(event())));status.textContent=result==='shared'?'Plik przekazany. Potwierdź import w aplikacji kalendarza.':'Pobrano ICS. Otwórz plik w Apple Calendar; jeśli Safari go nie otwiera, użyj Google Calendar lub przenieś plik na Maca.';});
 action('Add to Google Calendar',()=>{const a=document.createElement('a');a.href=googleUrl(event());a.target='_blank';a.rel='noopener noreferrer';a.click();});
 action('Download ICS file',()=>{download(calendarFile(ics(event())));status.textContent='Jeśli plik nie otwiera się w iOS, wybierz Google Calendar lub zaimportuj ICS na komputerze.';});
 action('Zamknij',()=>{dialog.close();dialog.remove();});dialog.append(heading,datePreview,buttons,options,note,status);document.body.append(dialog);dialog.showModal();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
}
export function start(data:Enrichment[]=[]):MutationObserver {
 if(!document.getElementById('ft-calendar-style')){const style=document.createElement('style');style.id='ft-calendar-style';style.textContent=`.ft-calendar{display:block;position:relative;z-index:30;margin:6px;max-width:calc(100% - 12px);padding:10px 8px;min-height:44px;border:1px solid currentColor;border-radius:8px;font:inherit;font-size:12px;color:inherit;background:transparent;cursor:pointer}.ft-calendar:focus-visible,[data-ft-dialog] button:focus-visible{outline:3px solid #a855f7}[data-ft-dialog]{border:1px solid #a855f7;border-radius:14px;padding:20px;max-width:min(460px,calc(100vw - 24px));max-height:85vh;overflow:auto;background:#fff;color:#222;font:16px system-ui}[data-ft-dialog]::backdrop{background:#0008}[data-ft-dialog] h2{font-size:20px;margin-bottom:16px}[data-ft-dialog] p{font-size:14px;margin:12px 0}[data-ft-dialog] summary{cursor:pointer;min-height:44px;padding:12px 0}[data-ft-dialog] details{margin-top:12px}[data-ft-dialog] [data-ft-date]{font-weight:600;font-size:16px}[data-ft-dialog] input{display:block;padding:10px;border:1px solid #888}.ft-actions{display:flex;flex-wrap:wrap;gap:8px}.ft-actions button{min-height:44px;padding:10px;border:1px solid #aaa;border-radius:8px;background:#f4efff;color:#222;cursor:pointer}`;document.head.append(style);}
 const lessons=new WeakMap<HTMLElement,Lesson>();
 const scan=()=>{const found=parse(document,data);const active=new Set(found.map(l=>l.element));for(const b of document.querySelectorAll<HTMLElement>('.ft-calendar'))if(!b.parentElement||!active.has(b.parentElement))b.remove();for(const lesson of found){lessons.set(lesson.element,lesson);if(lesson.element.querySelector('.ft-calendar'))continue;const button=document.createElement('button');button.type='button';button.className='ft-calendar';button.textContent='▦ Dodaj do kalendarza';button.onclick=e=>{e.preventDefault();e.stopPropagation();const current=lessons.get(lesson.element);if(current)show(current);};lesson.element.append(button);}};
 let pending=false;const observer=new MutationObserver(records=>{if(records.every(r=>(r.target instanceof Element)&&r.target.closest('[data-ft-dialog]')))return;if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;scan();});}});observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});scan();return observer;
}
