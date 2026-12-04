/* Illustrated regular-Career decisions. No draws or state writes in the renderer. */
(() => {
  "use strict";
  const stories = {
    transfer_rumour: {
      kicker: "Transfer rumour", title: "A scout in the stands.",
      body: "A club a division up has sent someone to watch. Your manager is also working out who he can build around next season.",
      choices: [
        {label:"Ask your agent to sound them out", sub:"Make a move likelier, but risk the manager’s trust.",
         fx:s=>{s.flags.scouted=true;s.flags.wantaway=true;},
         out:"The scout asks for another report. Word gets back to your manager, who leaves you out of the preseason planning chat."},
        {label:"Speak to your manager first", sub:"Build trust without committing to stay.",
         fx:s=>{s.morale+=3;},
         out:"You tell him what you’ve heard. He’s glad you came to him and asks what would make you want to stay."}
      ]
    },
    captaincy: {
      kicker: "Dressing room", title: "The captain’s armband.",
      body: "The manager holds out the armband before a tough run of games. The senior players are watching.",
      choices: [
        {label:"Take the armband", sub:"Earn trust and take responsibility for the team.",
         out:"You’ll lead the team out. When the results go against you, you’ll be the first player the manager asks to speak."},
        {label:"Back the vice-captain", sub:"Put the extra energy into your own football.",
         out:"The vice-captain keeps the armband. You tell him you’ll help settle the new signing instead."}
      ]
    }
  };
  const transfer = stories.transfer_rumour;
  const transferEvent = {
    id:"transfer_rumour",
    cond:s=>!s.daily&&!s.duel&&s.age>=18&&s.tier<4&&s.week>=4&&(s.ssn?.apps||0)>=8&&s.form>=62,
    kicker:transfer.kicker, head:transfer.title, body:transfer.body, choices:transfer.choices
  };
  function get(s, id) {
    return s&&!s.daily&&!s.duel&&Object.hasOwn(stories,id)?stories[id]:null;
  }
  function art(id){
    const scout=id==="transfer_rumour";
    const scene=scout
      ? '<path fill="#5d4c61" d="M0 0h640v202H0z"/><path fill="#b88080" d="M0 50h640v80H0z"/><path fill="#3f6551" d="M0 123h640v79H0z"/><path fill="#759466" d="M0 146h640v19H0zm0 34h640v22H0z"/><path d="M0 160l640-18m-412 60 49-79m-186 76 511-11" stroke="#cad6a5" stroke-width="2" opacity=".6" fill="none"/><path fill="#efc27f" d="M110 19h48v8h-48z"/><path stroke="#302834" d="M134 27v96" stroke-width="6"/><path d="M0 129h640" stroke="#211c26" stroke-width="7"/><path d="M69 130v72m69-72v72m431-72v72" stroke="#362b39" stroke-width="4"/><g transform="translate(475 82)" stroke="#231c28" stroke-width="3"><path fill="#342c3b" d="m-15 26-12 21-12 72h81l-13-72L13 27Z"/><path fill="#c29274" d="m-16-2 33-1-2 23-10 9-16-6z"/><path fill="#382d3a" d="M-23 5q-2-27 29-25 21 4 21 25z"/><path fill="#e1c9aa" d="m-25 48 39-7 6 37-39 7z"/><path stroke="#866a62" d="m-17 55 22-4m-20 12 22-4m-20 12 22-4"/></g>'
      : '<path fill="#453548" d="M0 0h640v202H0z"/><path fill="#604752" d="M0 153h640v49H0z"/><path d="M0 153h640M130 202l60-49m260 49-27-49" stroke="#302636" stroke-width="3"/>'+[102,210,318,426,534].map(x=>'<path fill="#61475a" stroke="#2d2530" stroke-width="4" d="M'+(x-42)+' 20h84v120h-84z"/><path stroke="#876977" stroke-width="2" d="M'+(x-28)+' 47h56m-56 7h56m-56 7h56"/>').join('')+'<path fill="#a67163" stroke="#2d2530" stroke-width="4" d="M57 136h526v20H57zm21 20h9v21h-9zm475 0h9v21h-9z"/><path fill="#e6ad5d" opacity=".2" d="M267 9h106l60 141H203Z"/><path stroke="#f0c571" stroke-width="5" d="M267 9h106"/><g transform="translate(321 98) rotate(-10)"><rect x="-41" y="-18" width="82" height="46" rx="9" fill="#edbd64" stroke="#372b39" stroke-width="4"/><path stroke="#9b624c" stroke-width="2" d="M-37-11h74m-74 32h74"/><path d="M12-3c-2-7-18-9-21 2-5 15 10 20 21 10" fill="none" stroke="#523c43" stroke-width="5"/></g>';
    return '<div class="wk-story-art"><svg viewBox="0 0 640 202" aria-hidden="true" focusable="false">'+scene+'</svg></div>';
  }
  window.WKStoryMoments = {get, transferEvent, art};
})();
