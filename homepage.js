(() => {
  const cta = document.querySelector(".cta");
  const label = document.querySelector(".action-label");
  const title = document.querySelector(".hero h1");
  const intro = document.querySelector(".intro");
  const meta = document.querySelector("#career-meta");
  const avatar = document.querySelector(".save-avatar");
  const startNew = document.querySelector(".new-career");
  const skins = ["skincolour1","skincolour2","skincolour3","skincolour4","skincolour5"];
  const hair = ["smarthairstyle","scruffyhairstyle","curlyhairstyle","wavyhairstyle","longhairstyle"];
  const shirts = ["blueshirt","redshirt","greenshirt","orangeshirt","purpleshirt"];

  function showCareerState() {
    let save;
    try { save=JSON.parse(localStorage.getItem("wonderkid_save")); } catch {}
    const returning=!save?.daily && typeof save?.name==="string" && !!save?.club?.name && Number.isInteger(save?.season) && !!save.car && !!save.attrs;
    cta.href=returning ? "play.html#continue-career" : "play.html#new-career";
    label.textContent=returning ? "Continue career" : "Start your career";
    title.innerHTML=returning ? "Back to<br><span>the pitch.</span>" : "You’re 16.<br><span>Your coach<br>is waiting.</span>";
    intro.textContent=returning ? "Pick up where you left off." : "Start on a muddy academy pitch. How far you go is up to you.";
    avatar.hidden=startNew.hidden=!returning;
    meta.textContent=returning ? [save.name.slice(0,32),String(save.club.name).slice(0,40),"Season "+save.season].join(" · ") : "Free to play · No account · Autosaves in your browser";
    if(!returning) return;
    const av=save.av || {};
    const set=(query,items,i)=>{avatar.querySelector(query).src=(Number.isInteger(i)&&items[i] ? items[i] : items[0])+".png";};
    set(".skin",skins,av.s);
    set(".kit",shirts,av.k);
    set(".hair",hair,av.h);
  }

  showCareerState();
  addEventListener("pageshow",showCareerState);
  addEventListener("storage",e=>{if(e.key===null||e.key==="wonderkid_save")showCareerState();});
  const scene=document.querySelector(".scene");
  const button=document.querySelector(".motion");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const visibility=()=>{button.hidden=motion.matches;};
  visibility();
  motion.addEventListener("change",visibility);
  button.addEventListener("click",()=>{
    const paused=scene.toggleAttribute("data-paused");
    const label=paused ? "Play animation" : "Pause animation";
    button.setAttribute("aria-label",label);
    button.title=label;
    button.querySelector("path").setAttribute("d",paused?"m9 5 10 7-10 7Z":"M9 5v14m6-14v14");
  });
})();
