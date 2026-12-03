/* Separate dated saves. A newer Daily never has to replace an older one. */
const DAILY_SAVE_PREFIX="wk_daily_save:";
const REGULAR_SAVE_KEY="wonderkid_save";
const dailySlotPattern=/^\d{4}-\d{2}-\d{2}(?::legacy)?$/;
function dailySaveSlot(run){
  return run.dailySlot===run.daily+":legacy" ? run.dailySlot : run.daily;
}
function readDailySave(slot){
  if(!dailySlotPattern.test(slot||""))return null;
  try{
    const run=JSON.parse(localStorage.getItem(DAILY_SAVE_PREFIX+slot));
    return run?.daily===slot.slice(0,10) && run.club && run.car ? run : null;
  }catch{return null;}
}
function writeDailySave(run){
  if(!dailySlotPattern.test(run?.daily||""))return false;
  try{localStorage.setItem(DAILY_SAVE_PREFIX+dailySaveSlot(run),JSON.stringify(run));return true;}catch{return false;}
}
function deleteDailySave(run){
  if(!dailySlotPattern.test(run?.daily||""))return;
  try{localStorage.removeItem(DAILY_SAVE_PREFIX+dailySaveSlot(run));}catch{}
}
function migrateDailySave(){
  try{
    const raw=localStorage.getItem(REGULAR_SAVE_KEY), run=JSON.parse(raw);
    if(!run?.daily || !dailySlotPattern.test(run.daily) || run.daily.length!==10 || !run.car || !run.club)return;
    const target=DAILY_SAVE_PREFIX+run.daily;
    const existing=localStorage.getItem(target);
    if(existing===raw){localStorage.removeItem(REGULAR_SAVE_KEY);return;}
    if(existing!==null){
      const recovery=target+":legacy";
      const backup=localStorage.getItem(recovery);
      if(backup!==null && backup!==JSON.stringify({...run,dailySlot:run.daily+":legacy"}))return;
      run.dailySlot=run.daily+":legacy";
    }
    // Always write the new copy before removing the old shared slot.
    if(writeDailySave(run))localStorage.removeItem(REGULAR_SAVE_KEY);
  }catch{}
}
function listDailySaves(today=dailyUtcKey()){
  const slots=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith(DAILY_SAVE_PREFIX)){
        const slot=key.slice(DAILY_SAVE_PREFIX.length);
        if(slot!==today && readDailySave(slot))slots.push(slot);
      }
    }
  }catch{}
  return slots.sort().reverse();
}
