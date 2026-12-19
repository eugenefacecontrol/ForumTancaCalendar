import {parse,type Enrichment,type Lesson} from './parser.ts';
import {ics} from './ics.ts';
import {googleUrl} from './google.ts';
import {apple,calendarFile,download} from './platform.ts';
import {icon,buttonContent,type IconName} from './icons.ts';
import {calendarStyle} from './ui-style.ts';
import {watchSchedule,refreshSchedule} from './observe.ts';
import {shiftDate} from './event.ts';
export function nextOccurrenceDate(weekday:number,today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())):string {const current=(new Date(`${today}T12:00:00Z`).getUTCDay()+6)%7;return shiftDate(today,(weekday-current+7)%7);}
function show(lesson:Lesson):void {
 document.querySelector('[data-ft-dialog]')?.remove();const dialog=document.createElement('dialog');dialog.dataset.ftDialog='';
 dialog.setAttribute('aria-labelledby','ft-calendar-heading');
 const heading=document.createElement('h2');heading.id='ft-calendar-heading';heading.textContent=lesson.event.title;
 const top=document.createElement('div');top.className='ft-dialog-top';const brand=document.createElement('span');brand.className='ft-eyebrow';brand.textContent='Forum Tańca · Kalendarz';
 const close=document.createElement('button');close.type='button';close.className='ft-close';close.setAttribute('aria-label','Zamknij');close.append(icon('close'));close.onclick=()=>{dialog.close();dialog.remove();};top.append(brand,close);
 const teachers=document.createElement('p');teachers.className='ft-teachers';teachers.textContent=[lesson.event.instructor,lesson.event.room&&`Sala ${lesson.event.room}`].filter(Boolean).join(' · ');
 const label=document.createElement('label');label.textContent='Data zajęć (Europe/Warsaw) ';
 const date=document.createElement('input');date.type='date';date.required=true;date.value=nextOccurrenceDate(lesson.weekday);label.append(date);
 const datePreview=document.createElement('span');datePreview.dataset.ftDate='';
 const updateDate=()=>{datePreview.textContent=date.value?new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(`${date.value}T12:00:00Z`)):'Wybierz datę';};date.oninput=updateDate;updateDate();
 const options=document.createElement('details'),summary=document.createElement('summary');
 const dateIcon=document.createElement('span');dateIcon.className='ft-date-icon';dateIcon.append(icon('calendar'));
 const dateText=document.createElement('span');dateText.className='ft-date-text';const change=document.createElement('span');change.className='ft-date-change';change.textContent='Zmień datę';dateText.append(datePreview,change);
 const chevron=icon('chevron');chevron.classList.add('ft-date-chevron');summary.append(dateIcon,dateText,chevron);
 const weeks=document.createElement('div');weeks.className='ft-week-actions';const fields=document.createElement('div');fields.className='ft-date-fields';fields.append(label,weeks);options.append(summary,fields);
 const note=document.createElement('p');note.className='ft-note';note.textContent='Data na podstawie dnia tygodnia (Europe/Warsaw).';
 const status=document.createElement('p');status.setAttribute('role','status');
 const buttons=document.createElement('div');buttons.className='ft-actions';
 function action(text:string,fn:()=>void|Promise<void>,target=buttons,name:IconName='calendar'){const b=document.createElement('button');b.type='button';buttonContent(b,text,name);b.onclick=async()=>{try{await fn();}catch(e){if(e instanceof Error&&e.name==='AbortError')return;status.textContent=e instanceof Error?e.message:'Nie udało się otworzyć kalendarza. Pobierz ICS lub wybierz Google Calendar.';}};target.append(b);return b;}
 function event(){if(!date.value)throw new Error('Wybierz datę.');return {...lesson.event,date:date.value};}
 action('Poprzedni tydzień',()=>{date.value=shiftDate(date.value,-7);updateDate();},weeks,'left');action('Następny tydzień',()=>{date.value=shiftDate(date.value,7);updateDate();},weeks,'right');
 const appleButton=action('Add to Apple Calendar (.ics)',async()=>{const result=await apple(calendarFile(ics(event())));status.textContent=result==='shared'?'Plik przekazany. Potwierdź import w aplikacji kalendarza.':'Pobrano ICS. Otwórz plik w Apple Calendar; jeśli Safari go nie otwiera, użyj Google Calendar lub przenieś plik na Maca.';});
 appleButton.className='ft-action-primary';
 action('Add to Google Calendar',()=>{const a=document.createElement('a');a.href=googleUrl(event());a.target='_blank';a.rel='noopener noreferrer';a.click();});
 action('Download ICS file',()=>{download(calendarFile(ics(event())));status.textContent='Jeśli plik nie otwiera się w iOS, wybierz Google Calendar lub zaimportuj ICS na komputerze.';},buttons,'download');
 dialog.append(top,heading,teachers,options,buttons,note,status);document.body.append(dialog);dialog.showModal();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
}
export function start(data:Enrichment[]=[]):{update:(next:Enrichment[])=>void;disconnect:()=>void} {
 if(!document.getElementById('ft-calendar-style')){const style=document.createElement('style');style.id='ft-calendar-style';style.textContent=calendarStyle;document.head.append(style);}
 const lessons=new WeakMap<HTMLElement,Lesson>();
 const scan=()=>{const found=parse(document,data);const active=new Set(found.map(l=>l.element));for(const b of document.querySelectorAll<HTMLElement>('.ft-calendar'))if(!b.parentElement||!active.has(b.parentElement))b.remove();for(const badge of document.querySelectorAll<HTMLElement>('.ft-room'))if(!badge.closest('div.h-full.rounded-xl.overflow-hidden')||!active.has(badge.closest<HTMLElement>('div.h-full.rounded-xl.overflow-hidden')!))badge.remove();for(const lesson of found){lessons.set(lesson.element,lesson);
 const existing=lesson.element.querySelector<HTMLElement>('.ft-room');if(lesson.event.room){const text=`Sala ${lesson.event.room}`;if(existing){if(existing.textContent!==text)existing.textContent=text;}else{const badge=document.createElement('span');badge.className='ft-room';badge.textContent=text;lesson.element.querySelector('h3')?.insertAdjacentElement('afterend',badge);}}else existing?.remove();if(lesson.element.querySelector('.ft-calendar'))continue;const button=document.createElement('button');button.type='button';button.className='ft-calendar';buttonContent(button,'Dodaj do kalendarza','calendar');button.onclick=e=>{e.preventDefault();e.stopPropagation();const current=lessons.get(lesson.element);if(current)show(current);};lesson.element.append(button);}};
 const disconnect=watchSchedule(scan);return {disconnect,update:next=>{data=next;refreshSchedule();}};
}
