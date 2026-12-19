const mainSelector='main[aria-label^="Grafik zajęć"]';
const ownSelector='.ft-calendar,.ft-room,.ft-mobile-tools,.ft-person,.ft-deck-controls,.ft-deck-footer,.ft-deck-room,.ft-deck-open,[data-ft-dialog],[data-ft-profile]';
const listeners=new Set<()=>void>();
let observer:MutationObserver|undefined,pending=false;
export function refreshSchedule():void {if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;for(const listener of listeners)listener();});}
function owned(node:Node):boolean{return node instanceof Element&&node.matches(ownSelector);}
// One observer and one animation-frame batch shared by calendar, layout and profile modules.
export function watchSchedule(listener:()=>void):()=>void {
 listeners.add(listener);
 if(!observer){observer=new MutationObserver(records=>{const main=document.querySelector(mainSelector);if(records.some(r=>{
 const target=r.target instanceof Element?r.target:r.target.parentElement;
 if(target?.closest(ownSelector))return false;
 if(r.type==='childList'&&[...r.addedNodes,...r.removedNodes].length&&[...r.addedNodes,...r.removedNodes].every(owned))return false;
 if(main?.contains(r.target))return !target?.closest('nav,footer');
 return r.type==='childList'&&[...r.addedNodes,...r.removedNodes].some(n=>n instanceof Element&&(n.matches(mainSelector)||!!n.querySelector(mainSelector)));
 }))refreshSchedule();});observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});}
 listener();
 return ()=>{listeners.delete(listener);if(!listeners.size){observer?.disconnect();observer=undefined;}};
}
