// This document has no game state, user inputs, invite fragment or referrer.
(() => {
  'use strict';
  if(window.parent===window)return;
  const {id,validate}=window.WKMetricsSchema;
  const origin=location.origin;
  const paths={home:'/',play:'/play.html',game:'/wonderkid.html',guide:'/howtoplay.html',privacy:'/privacy.html'};
  const referringSites={youtube:'https://www.youtube.com/',reddit:'https://www.reddit.com/',google:'https://www.google.com/',instagram:'https://www.instagram.com/',tiktok:'https://www.tiktok.com/',facebook:'https://www.facebook.com/',bing:'https://www.bing.com/',discord:'https://discord.com/'};
  let enabled=false,sourcePage='play',sourceReferrer='';
  window['ga-disable-'+id]=true;
  window.dataLayer=[];
  function tag(){window.dataLayer.push(arguments);}
  function enable(page,referral){
    if(enabled)return;
    sourcePage=page;
    sourceReferrer=referringSites[referral]||'';
    enabled=true;
    window['ga-disable-'+id]=false;
    tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    tag('consent','update',{analytics_storage:'granted'});
    tag('js',new Date());
    tag('config',id,{
      send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:origin+paths[sourcePage],page_referrer:sourceReferrer,page_title:'Wonderkid'
    });
    const script=document.createElement('script');
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    script.async=true;script.referrerPolicy='no-referrer';
    document.head.append(script);
  }
  window.addEventListener('message',e=>{
    if(e.source!==window.parent||e.origin!==origin||e.data?.scope!=='wk-metrics-v1')return;
    const {type,name,values}=e.data;
    if(type==='stop'){
      enabled=false;window['ga-disable-'+id]=true;
      return;
    }
    if(type!=='event')return;
    const clean=validate(name,values);
    if(!clean)return;
    if(name==='page_view'){
      if(enabled)return;
      enable(clean.page,clean.referral);
      tag('event',name,{send_to:id,page_location:origin+paths[clean.page],page_referrer:sourceReferrer,page_title:'Wonderkid'});
    }else if(enabled){
      tag('event',name,{...clean,send_to:id,page_location:origin+paths[sourcePage],page_referrer:sourceReferrer,page_title:'Wonderkid'});
    }
  });
  window.parent.postMessage({scope:'wk-metrics-v1',type:'ready'},origin);
})();
