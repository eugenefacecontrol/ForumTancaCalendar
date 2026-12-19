import {address,type CalendarEvent} from './event.ts';
export const days=['Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota','Niedziela'];
const dayKeys=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
export interface Enrichment {name:string;start_time:string;day_of_week:string;room_number?:number;level?:string;instructors?:string[];start_date?:string;is_cancelled?:boolean;}
export interface Lesson {element:HTMLElement;event:Omit<CalendarEvent,'date'>;weekday:number;startDate?:string;}
export function selectedDay(root:Document):number {return days.findIndex(day=>[...root.querySelectorAll('button')].some(b=>b.textContent?.trim()===day&&b.classList.contains('bg-card')));}
export function parse(root:Document,data:Enrichment[]=[]):Lesson[]{
 const schedule=root.querySelector('main[aria-label^="Grafik zajęć"]');if(!schedule)return [];const weekday=selectedDay(root);if(weekday<0)return [];
 return [...schedule.querySelectorAll<HTMLElement>('h3')].flatMap(h=>{
 const element=h.closest<HTMLElement>('div.h-full.rounded-xl.overflow-hidden');if(!element)return [];
 const time=element.querySelector('span.uppercase')?.textContent?.match(/^(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})$/);if(!time)return [];
 const title=h.textContent?.trim();if(!title)return [];
 const instructor=h.parentElement?.querySelector('svg.lucide-users')?.parentElement?.querySelector('span')?.textContent?.trim();
 const candidates=data.filter(c=>c.name===title&&c.start_time===time[1]&&c.day_of_week===dayKeys[weekday]&&(!instructor||(Array.isArray(c.instructors)&&c.instructors.join(' & ')===instructor)));
 const extra=candidates.length===1?candidates[0]:undefined;
 // A red cancellation overlay is also detected from the site's visible copy.
 if(extra?.is_cancelled||/odwołane|szkoła zamknięta|koniec cyklu/i.test(element.textContent??''))return [];
 return [{element,weekday,startDate:extra?.start_date??undefined,event:{title,start:time[1],end:time[2],instructor,room:typeof extra?.room_number==='number'&&Number.isInteger(extra.room_number)&&extra.room_number>0?String(extra.room_number):undefined,level:extra?.level,notes:h.parentElement?.querySelector('p')?.textContent??undefined,address,source:'https://forumtanca.pl/grafik'}}];
 });
}
