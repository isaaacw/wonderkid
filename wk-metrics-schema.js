// The metrics transport accepts only these fixed event names and categorical values.
(() => {
  'use strict';
  const LANGUAGES=new Set(['en','pt-BR','es','fr','de']);
  const MODES=new Set(['career','daily','duel']);
  const LENGTHS=new Set(['full','sprint']);
  const FORMATS=new Set(['same','own']);
  const MOMENTS=new Set(['domestic_final','european_final','world_final','league_finale','shootout','award']);
  const PAGES=new Set(['home','play','game','guide','privacy']);
  const REFERRERS=new Set(['youtube','reddit','google','instagram','tiktok','facebook','bing','discord']);
  const RUN_EVENTS=new Set(['mode_started','gameplay_language','season_one_finished','career_finished','moment_interaction']);
  function validate(name, raw) {
    if(!raw || typeof raw!=='object')return null;
    if(name==='page_view')return PAGES.has(raw.page)?{page:raw.page,...(REFERRERS.has(raw.referral)?{referral:raw.referral}:{})}:null;
    if(name==='manager_teaser_click')return {};
    if(!RUN_EVENTS.has(name)||!LANGUAGES.has(raw.game_language)||!MODES.has(raw.game_mode))return null;
    const clean={game_language:raw.game_language,game_mode:raw.game_mode};
    if(clean.game_mode==='duel'){
      if(!LENGTHS.has(raw.duel_length)||!FORMATS.has(raw.duel_format))return null;
      clean.duel_length=raw.duel_length;clean.duel_format=raw.duel_format;
    }
    if(name==='moment_interaction'){
      if((raw.moment_action!=='watch'&&raw.moment_action!=='skip')||!MOMENTS.has(raw.moment_kind))return null;
      clean.moment_action=raw.moment_action;clean.moment_kind=raw.moment_kind;
    }
    return clean;
  }
  window.WKMetricsSchema=Object.freeze({validate,id:'G-NDSWDGZ3Z3'});
})();
