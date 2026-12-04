// Optional, categorical gameplay measurements. No tracking library runs before opt-in.
(() => {
  'use strict';
  const {id,validate}=window.WKMetricsSchema;
  const choiceKey='wk_analytics_choice_v1',marksKey='wk_analytics_milestones_v1';
  const origin=location.origin;
  const paths={'/':'home','/index.html':'home','/play.html':'play','/wonderkid.html':'game','/howtoplay.html':'guide','/privacy.html':'privacy'};
  // The main game is embedded on Play. Only the outer page owns consent and the tag.
  const embedded=window.parent!==window;
  window['ga-disable-'+id]=true;
  const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  const save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
  let consent=read(choiceKey),frame=null,transportReady=false,pending=[],limit=0;
  let readState=()=>null,shown=false,panel,settings;
  const onceMemory=new Set(),regularTokens=new WeakMap();
  function bridge(){try{const p=window.parent;return p.location.origin===origin&&p.location.pathname.endsWith('/play.html')?p.WKAnalytics:null;}catch{return null;}}
  function allowed(){return embedded ? bridge()?.allowed()===true : consent==='allow';}
  function post(name,values){frame.contentWindow.postMessage({scope:'wk-metrics-v1',type:'event',name,values},origin);}
  function referral(){
    // Only known public source categories survive. Never read or forward the path,
    // parameters, account name, custom host or invite token from a referrer.
    let host;try{host=new URL(document.referrer).hostname.toLowerCase();}catch{return null;}
    if(/^(?:(?:www|m)\.)?youtube\.com$/.test(host)||host==='youtu.be')return 'youtube';
    if(/^(?:(?:www|old|new|m)\.)?reddit\.com$/.test(host))return 'reddit';
    if(/^(?:www\.)?google\.(?:com|co\.uk|com\.br|de|fr|es|pt)$/.test(host))return 'google';
    if(/^(?:(?:www|l|lm)\.)?instagram\.com$/.test(host))return 'instagram';
    if(/^(?:(?:www|vm|vt)\.)?tiktok\.com$/.test(host))return 'tiktok';
    if(/^(?:(?:www|m|l|lm)\.)?facebook\.com$/.test(host))return 'facebook';
    if(host==='www.bing.com'||host==='bing.com')return 'bing';
    if(host==='discord.com'||host==='discord.gg')return 'discord';
    return null;
  }
  function startFrame(){
    if(embedded||!allowed()||frame||!document.body)return;
    const route=paths[location.pathname]||paths['/'+location.pathname.split('/').pop()];
    if(!route)return;
    frame=document.createElement('iframe');
    frame.hidden=true;
    frame.tabIndex=-1;
    frame.title='Wonderkid analytics';
    frame.referrerPolicy='no-referrer';
    frame.src=new URL('wk-analytics-frame.html',document.baseURI).href;
    pending.unshift(['page_view',validate('page_view',{page:route,referral:referral()})]);
    document.body.append(frame);
  }
  function stopFrame(){
    if(frame){
      try{frame.contentWindow['ga-disable-'+id]=true;
        frame.contentWindow.postMessage({scope:'wk-metrics-v1',type:'stop'},origin);
      }catch{}
      frame.remove();frame=null;
    }
    transportReady=false;pending=[];
    try{
      for(const row of document.cookie.split(';')){
        const name=row.split('=')[0].trim();
        if(!/^_ga(?:_[A-Z0-9]+)?$/i.test(name))continue;
        document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie=name+'=; Max-Age=0; Path=/; Domain='+location.hostname+'; SameSite=Lax';
      }
    }catch{}
  }
  function emit(name,raw){
    const values=validate(name,raw);
    if(!values||!allowed())return false;
    if(embedded)return bridge()?.accept(name,values)===true;
    if(++limit>1200)return false;
    startFrame();
    if(transportReady){post(name,values);return true;}
    if(pending.length>=50)return false;
    pending.push([name,values]);return true;
  }
  window.addEventListener('message',e=>{
    if(!allowed()||!frame||e.source!==frame.contentWindow||e.origin!==origin||
      e.data?.scope!=='wk-metrics-v1'||e.data?.type!=='ready'||transportReady)return;
    transportReady=true;
    for(const row of pending)post(...row);
    pending=[];
  });
  const marks=()=>{try{const rows=JSON.parse(read(marksKey));return rows&&Object.getPrototypeOf(rows)===Object.prototype?rows:{};}catch{return {};}};
  function first(key,type,perform){
    const memo=key+'|'+type,all=marks();
    if(onceMemory.has(memo)||(Array.isArray(all[key])&&all[key].includes(type)))return false;
    if(!perform())return false;
    onceMemory.add(memo);
    if(!Array.isArray(all[key]))all[key]=[];
    all[key].push(type);
    for(const old of Object.keys(all).slice(0,Math.max(0,Object.keys(all).length-180)))delete all[old];
    save(marksKey,JSON.stringify(all));
    return true;
  }
  const regularKey='wk_analytics_regular_slot_v1';
  function modeOf(state){
    if(state?.duel)return 'duel';
    if(state?.daily)return 'daily';
    return 'career';
  }
  function runKey(state, fresh=false){
    if(!state)return null;
    if(modeOf(state)==='duel'){
      const {seed,mode,length,seat}=state.duel;
      return /^[0-9a-f]{8}$/.test(seed)&&['same','own'].includes(mode)&&['full','sprint'].includes(length)&&[1,2].includes(seat)?
        'd:'+seed+':'+mode+':'+length+':'+seat:null;
    }
    if(modeOf(state)==='daily')return /^\d{4}-\d{2}-\d{2}$/.test(state.daily)?'c:'+state.daily:null;
    if(regularTokens.has(state))return regularTokens.get(state);
    // Token is not a user/device identifier. It distinguishes replaced save slots locally only.
    const old=read(regularKey);
    if(!fresh){
      const key=old||'r:existing';
      regularTokens.set(state,key);
      return key;
    }
    if(!allowed()&&old===null)return 'r:existing';
    const key='r:'+String(Date.now())+':'+String(performance.now());
    regularTokens.set(state,key);
    save(regularKey,key);
    return key;
  }
  function afterLanguage(send){
    // A Daily can start while HTML parses. Wait for the language actually rendered,
    // not the browser suggestion or an as-yet-unloaded translation pack.
    const step=(attempt)=>{
      if(!allowed())return;
      const locale=window.WKLocale;
      if(attempt<40&&(!locale||locale.get()!==locale.preferred())){
        setTimeout(()=>step(attempt+1),50);return;
      }
      send(locale?.get()||'en');
    };
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>step(0),0),{once:true});
    else step(0);
  }
  function metric(name,state,details={},fresh=false){
    const key=runKey(state,fresh);
    if(!key||!allowed())return;
    const mode=modeOf(state);
    const subtype=mode==='duel'?{duel_format:state.duel.mode,duel_length:state.duel.length}:{};
    const moment=details.moment_kind;
    const when=state.season+':'+state.week;
    afterLanguage(language=>{
      // Record only post-consent actions. Never queue a history from an old save.
      const type=name==='gameplay_language'?name+':'+language:name==='moment_interaction'?name+':'+moment+':'+details.moment_action+':'+when:name;
      first(key,type,()=>emit(name,{game_language:language,game_mode:mode,...subtype,...details}));
    });
  }
  const UI={
    en:['Help improve Wonderkid','May we use Google Analytics to measure play? We never send names, saves or invite links.','Allow analytics','No thanks','Analytics settings','Analytics are optional.'],
    'pt-BR':['Ajude a melhorar o Wonderkid','Podemos usar o Google Analytics para medir o uso do jogo? Não enviamos nomes, jogos salvos nem links de convite.','Permitir análises','Não, obrigado','Configurações de análise','As análises são opcionais.'],
    es:['Ayuda a mejorar Wonderkid','¿Podemos usar Google Analytics para medir el uso del juego? No enviamos nombres, partidas guardadas ni enlaces de invitación.','Permitir el análisis','No, gracias','Ajustes de análisis','El análisis es opcional.'],
    fr:['Aide-nous à améliorer Wonderkid','Peut-on utiliser Google Analytics pour mesurer l’usage du jeu ? On n’envoie ni noms, ni sauvegardes, ni liens d’invitation.','Autoriser la mesure','Non merci','Paramètres de mesure','La mesure est facultative.'],
    de:['Hilf uns, Wonderkid zu verbessern','Dürfen wir Google Analytics nutzen, um die Spielnutzung zu messen? Wir senden keine Namen, Spielstände oder Einladungslinks.','Analyse erlauben','Nein, danke','Analyse-Einstellungen','Die Analyse ist optional.']
  };
  const NOTICE={
    en:'Analytics is off until you choose to allow it. We send the language and game mode in use, milestones such as finishing a season or career, and whether you watch or skip a match moment. We do not include player names, saves, invite links or result links. Change your choice at any time in Analytics settings. This choice does not control advertising.',
    'pt-BR':'As análises só são ativadas com sua permissão. Enviamos o idioma e o modo de jogo em uso, marcos como a conclusão de uma temporada ou carreira e se você assiste ou pula um momento da partida. Não enviamos nomes de jogadores, jogos salvos, convites nem links de resultados. Você pode mudar sua escolha a qualquer momento nas configurações de análise. Essa escolha não controla a publicidade.',
    es:'El análisis está desactivado hasta que lo autorices. Enviamos el idioma y el modo de juego en uso, hitos como terminar una temporada o carrera y si ves o saltas un momento del partido. No incluimos nombres de jugadores, partidas guardadas ni enlaces de invitación o de resultados. Puedes cambiar tu elección en cualquier momento en Ajustes de análisis. Esta elección no controla la publicidad.',
    fr:'La mesure est désactivée tant que tu ne l’autorises pas. Nous envoyons la langue et le mode de jeu utilisés, des jalons comme la fin d’une saison ou d’une carrière, et le fait de regarder ou de passer un temps fort. Nous n’envoyons ni noms de joueurs, ni sauvegardes, ni liens d’invitation ou de résultats. Tu peux modifier ton choix à tout moment dans les paramètres de mesure. Ce choix ne gère pas la publicité.',
    de:'Die Analyse bleibt aus, bis du sie erlaubst. Wir übermitteln die verwendete Sprache und den Spielmodus, Meilensteine wie den Abschluss einer Saison oder Karriere und ob du eine Spielszene ansiehst oder überspringst. Spielernamen, Spielstände sowie Einladungs- und Ergebnislinks senden wir nicht. Du kannst deine Wahl jederzeit in den Analyse-Einstellungen ändern. Diese Wahl steuert keine Werbung.'
  };
  function words(){return UI[window.WKLocale?.get()]||UI.en;}
  function repaint(){
    const [title,body,yes,no,label]=words();
    panel?.querySelector('strong')?.replaceChildren(title);
    panel?.querySelector('p')?.replaceChildren(body);
    panel?.querySelector('[data-wk-metrics-allow]')?.replaceChildren(yes);
    panel?.querySelector('[data-wk-metrics-deny]')?.replaceChildren(no);
    settings?.replaceChildren(label);
    document.querySelector('[data-wk-analytics-notice]')?.replaceChildren(NOTICE[window.WKLocale?.get()]||NOTICE.en);
  }
  function choose(value){
    consent=value;
    save(choiceKey,value);
    panel.hidden=true;shown=false;settings.setAttribute('aria-expanded','false');
    if(allowed()){
      startFrame();
      try{
        const hostGame=document.querySelector('iframe#game');
        if(hostGame)hostGame.contentWindow.WKAnalytics?.language();
        else window.WKAnalytics.language();
      }catch{}
    }else stopFrame();
    settings.focus({preventScroll:true});
  }
  function init(){
    if(embedded)return;
    panel=document.createElement('section');
    panel.className='wk-metrics-panel';panel.id='wk-metrics-preferences';
    panel.setAttribute('data-wk-no-localize','');
    panel.setAttribute('aria-labelledby','wk-metrics-title');
    panel.innerHTML='<strong id="wk-metrics-title"></strong><p></p><div class="wk-metrics-buttons"><button type="button" data-wk-metrics-allow></button><button type="button" data-wk-metrics-deny></button></div>';
    panel.querySelector('[data-wk-metrics-allow]').onclick=()=>choose('allow');
    panel.querySelector('[data-wk-metrics-deny]').onclick=()=>choose('deny');
    if(consent==='allow'||consent==='deny')panel.hidden=true;
    else shown=true;
    settings=document.createElement('button');
    settings.type='button';settings.className='wk-metrics-settings';
    settings.setAttribute('data-wk-no-localize','');
    settings.setAttribute('aria-controls',panel.id);
    settings.setAttribute('aria-expanded',String(shown));
    settings.onclick=()=>{shown=!shown;panel.hidden=!shown;settings.setAttribute('aria-expanded',String(shown));if(shown)panel.querySelector('button').focus();};
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.hidden=true;shown=false;settings.setAttribute('aria-expanded','false');settings.focus();}});
    const footer=document.querySelector('footer')||document.body;
    footer.append(settings);document.body.append(panel);
    repaint();
    if(window.MutationObserver)new MutationObserver(repaint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    if(allowed())startFrame();
  }
  window.addEventListener('storage',e=>{
    if(embedded||e.key!==choiceKey)return;
    consent=e.newValue;
    if(allowed())startFrame();else stopFrame();
    if(panel){panel.hidden=consent==='allow'||consent==='deny';shown=!panel.hidden;settings.setAttribute('aria-expanded',String(shown));}
  });
  window.WKAnalytics=Object.freeze({
    allowed,
    accept:(name,data)=>name!=='page_view'&&emit(name,data),
    bind:getter=>{readState=getter;},
    start:state=>{metric('mode_started',state,{},true);metric('gameplay_language',state);},
    language:()=>{const state=readState();if(state)metric('gameplay_language',state);},
    firstSeason:state=>{if(state?.season===1)metric('season_one_finished',state);},
    finish:state=>metric('career_finished',state),
    moment:(action,kind)=>metric('moment_interaction',readState(),{moment_action:action,moment_kind:kind}),
    managerVote:()=>emit('manager_teaser_click',{})
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
