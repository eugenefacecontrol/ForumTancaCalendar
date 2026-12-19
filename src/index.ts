import {start} from './ui.ts';
import {startMobile} from './mobile.ts';
import {startProfiles} from './instructors.ts';
import {watchSchedule} from './observe.ts';
import type {Enrichment} from './parser.ts';

// Show the UI immediately. Fetch optional school data only when the schedule is visited.
function main(){
 startMobile();const calendar=start(),profiles=startProfiles();let loading=false;
 watchSchedule(()=>{if(loading||!document.querySelector('main[aria-label^="Grafik zajęć"]'))return;loading=true;void enrich();});
 async function enrich(){let data:Enrichment[]=[];let employees:unknown=[];
 try{const response=await fetch('https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/rag-data/rag.json',{signal:AbortSignal.timeout(6000)});if(response.ok){const json:unknown=await response.json();if(json&&typeof json==='object'&&'employees' in json)employees=json.employees;if(json&&typeof json==='object'&&'classes' in json&&Array.isArray(json.classes))data=json.classes.filter((c):c is Enrichment=>!!c&&typeof c.name==='string'&&typeof c.start_time==='string'&&typeof c.day_of_week==='string');}}catch{/* Enrichment is optional and may be blocked by CORS or connectivity. */}
 calendar.update(data);profiles.update(employees);
 }
}
main();
