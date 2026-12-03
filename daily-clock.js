/* The Daily Challenge follows the UTC date on every supported screen. */
const DAILY_DAY_MS = 86400000;
function dailyUtcKey(now = new Date()) { return now.toISOString().slice(0,10); }
function dailyTimeLeft(now = Date.now()) {
  const tomorrow = (Math.floor(now / DAILY_DAY_MS) + 1) * DAILY_DAY_MS;
  let seconds = Math.ceil((tomorrow - now) / 1000);
  const h = Math.floor(seconds / 3600); seconds %= 3600;
  const m = Math.floor(seconds / 60); seconds %= 60;
  return [h,m,seconds].map(n=>String(n).padStart(2,"0")).join(":");
}
let dailyClockDate = dailyUtcKey();
function refreshDailyClock(){
  const now=new Date();
  const day=dailyUtcKey(now);
  const text="New challenge in "+dailyTimeLeft(now.getTime());
  document.querySelectorAll("[data-daily-countdown]").forEach(el=>{
    if(el.textContent!==text)el.textContent=text;
  });
  if(day!==dailyClockDate){
    dailyClockDate=day;
    window.dispatchEvent(new Event("wonderkid:daily-rollover"));
  }
}
setInterval(refreshDailyClock,1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshDailyClock();});
document.addEventListener("DOMContentLoaded",refreshDailyClock,{once:true});
window.addEventListener("pageshow",refreshDailyClock);
