export const ZONE='Europe/Warsaw';
export interface CalendarEvent { title:string; date:string; start:string; end:string; instructor?:string; room?:string; level?:string; notes?:string; address:string; source:string; }
export const address='ul. Marii Konopnickiej 29, 30-302 Kraków, Polska';
export function calendarTitle(e:CalendarEvent):string {const firstName=e.instructor?.split('&')[0].trim().split(/\s+/)[0];return firstName?`${e.title} — ${firstName}`:e.title;}
export function description(e:CalendarEvent):string{return [e.notes,e.instructor&&`Instruktor: ${e.instructor}`,e.room&&`Sala: ${e.room}`,e.level&&`Poziom: ${e.level}`,e.source].filter(Boolean).join('\n');}
export function shiftDate(date:string,days:number):string {const d=new Date(`${date}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
// Enumerate possible offsets, then round-trip through IANA data. Reject DST gaps and folds.
export function warsawInstant(date:string,time:string):Date {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Nieprawidłowa data lub godzina');
 const target=`${date}T${time}`;const wall=Date.parse(`${target}:00Z`);
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const matches=[60,120].map(offset=>new Date(wall-offset*60000)).filter(d=>fmt.format(d).replace(' ','T')===target);
 if(matches.length!==1)throw new Error('Niejednoznaczna lub nieistniejąca godzina (zmiana czasu). Wybierz inną datę.');
 return matches[0];
}
export function instants(e:CalendarEvent):[Date,Date]{const start=warsawInstant(e.date,e.start),end=warsawInstant(e.end<=e.start?shiftDate(e.date,1):e.date,e.end);return [start,end];}
export function stamp(d:Date):string{return d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');}
