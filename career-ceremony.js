/* Save-safe reveal: this displays a fixed, already committed ballot and never draws RNG. */
(function(){
  'use strict';
  const copy=(tag,text,cls)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text)e.textContent=text;
    return e;
  };
  const STAGE='<svg viewBox="0 0 650 164" aria-hidden="true"><path fill="#302337" d="M0 0h650v164H0z"/><path fill="#593845" d="M0 0h650L586 140H64z"/><path fill="#f5be74" opacity=".17" d="M103 0h62l250 132H57zm363 0h58l48 132H230Z"/><ellipse cx="325" cy="145" rx="149" ry="11" fill="#794d50"/><path fill="#2d2231" d="M285 110h80v36h-80z"/><path fill="#d19463" d="M281 110h88v12h-88z"/><circle cx="325" cy="77" r="34" fill="#ffd27b" stroke="#442839" stroke-width="4"/><path stroke="#aa623c" stroke-width="2" fill="none" d="m323 45 15 13 8 16-10 17-15 8-19-11-5-18 9-17ZM295 61l-4 13m52-17 10 7m-52 20-5 12m31 6 7 8m11-29 12 8m-48-42 1-4"/></svg>';
  function show(host,res,{back,player}){
    const board=res.bdoBoard.slice().sort((a,b)=>a.rank-b.rank);
    let step=0, timer;
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const phase=copy('div','', 'wk-ceremony-focus');
    const note=copy('p');
    const headline=copy('strong');
    const detail=copy('span');
    // Keep the same live region node across steps to announce the reveal.
    phase.setAttribute('aria-live','polite');phase.setAttribute('aria-atomic','true');phase.append(note,headline,detail);
    const art=copy('div','', 'wk-ceremony-art');art.innerHTML=STAGE;
    const controls=copy('div','', 'wk-ceremony-controls');
    const main=copy('button','','btn gold'), skip=copy('button','Skip to results','btn alt'), exit=copy('button','← Back to the review','btn alt');
    for(const button of [main,skip,exit])button.type='button';
    const list=copy('ol','','wk-ceremony-list');
    const outside=copy('p','','wk-ceremony-outside');
    outside.hidden=true;
    const breakdown=copy('section','','wk-ceremony-case');
    const breakdownTitle=copy('h3','Your season at a glance');
    const breakdownList=copy('ul');
    const stat=copy('p');
    stat.append(copy('span','Average match rating:'),document.createTextNode(' '),copy('b',Number(res.avg||0).toFixed(2)));
    breakdownList.replaceChildren(...(res.bdoCase||[]).map(item=>copy('li',item)));
    breakdown.append(breakdownTitle,stat,breakdownList);
    controls.append(main,skip);
    host.append(art,phase,controls,list,outside,breakdown,exit);
    const stop=()=>clearInterval(timer);
    function render(){
      let rows;
      if(step===0){
        note.textContent='Shortlist announced';headline.textContent='The final ten';detail.textContent='The names are out. The order isn’t.';
        rows=board.slice().sort((a,b)=>a.n.localeCompare(b.n));main.textContent='Start the reveal';
      }else if(step<=7){
        const rank=11-step;
        const entry=board.find(r=>r.rank===rank);
        note.textContent='The countdown';headline.textContent=entry?.n||'';detail.textContent='#'+rank;
        rows=board.filter(r=>r.rank>=rank).reverse();main.textContent=rank===4?'Reveal third place':'Next name';
      }else if(step===8){
        note.textContent='Third place';headline.textContent=board[2].n;detail.textContent='Two names left. One envelope.';
        rows=board.filter(r=>r.rank>=3).reverse();main.textContent='And the winner is…';
      }else{
        note.textContent="Ballon d'Or winner";headline.textContent=board[0].n;detail.textContent='';
        const runner=copy('span','Runner-up:');const runnerName=copy('b',board[1].n);
        detail.append(runner,document.createTextNode(' '),runnerName);
        rows=board;main.textContent='Replay the ceremony';
      }
      if(!reduce&&step){headline.classList.remove('wk-reveal-name');void headline.offsetWidth;headline.classList.add('wk-reveal-name');}
      else headline.classList.remove('wk-reveal-name');
      const focusedSkip=document.activeElement===skip;
      skip.hidden=step===9;
      if(focusedSkip&&skip.hidden)main.focus();
      list.replaceChildren(...rows.map(row=>{
        const li=copy('li','',row.you?'wk-ceremony-you':'');
        const name=copy('b',row.n); const club=copy('span',row.club);
        if(step)li.append(copy('span','#'+row.rank,'wk-ceremony-rank'));
        li.append(name,club); return li;
      }));
      breakdown.hidden=step!==9;
      outside.hidden=step!==9||res.bdoRank<=10;
      if(!outside.hidden){
        outside.replaceChildren(copy('strong','Your world ranking:'),document.createTextNode(' #'+res.bdoRank+' · '),copy('b',player.n));
      }
    }
    function run(){
      stop(); if(reduce||step>=7)return;
      timer=setInterval(()=>{if(!host.isConnected||step>=7){stop();return;}step++;render();if(step===7)stop();},850);
    }
    main.addEventListener('click',()=>{
      if(step===0){window.WKAnalytics?.moment('watch','award');step=1;render();run();}
      else if(step<7){step++;render();run();}
      else if(step<9){stop();step++;render();}
      else{stop();step=0;render();}
    });
    skip.addEventListener('click',()=>{window.WKAnalytics?.moment('skip','award');stop();step=9;render();});
    exit.addEventListener('click',()=>{stop();back();});
    render();
  }
  window.WKCareerCeremony={show};
})();
