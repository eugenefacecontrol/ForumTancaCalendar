import {calendarTitle,description,instants,stamp,type CalendarEvent} from './event.ts';
export const escapeText=(s:string):string=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r/g,'');
export function fold(s:string):string {let line='',out='';for(const c of s){if(new TextEncoder().encode(line+c).length>75){out+=line+'\r\n';line=' ';}line+=c;}return out+line;}
export function ics(e:CalendarEvent,now=new Date()):string {
 const [start,end]=instants(e);let hash=2166136261;for(const c of [e.title,e.date,e.start,e.room,e.instructor].join('|'))hash=Math.imul(hash^c.charCodeAt(0),16777619);
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Forum Tanca Calendar//PL','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-TIMEZONE:Europe/Warsaw','BEGIN:VEVENT',`UID:${(hash>>>0).toString(16)}-${stamp(start)}@forumtanca-calendar`,`DTSTAMP:${stamp(now)}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,`SUMMARY:${escapeText(calendarTitle(e))}`,`DESCRIPTION:${escapeText(description(e))}`,`LOCATION:${escapeText([e.address,e.room&&`Sala ${e.room}`].filter(Boolean).join(', '))}`,`URL:${e.source}`,'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
