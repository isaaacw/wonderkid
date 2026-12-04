const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const load=name=>readFileSync(join(__dirname,'..',name),'utf8');
const origin='https://wonderkidgame.com';
const plain=value=>JSON.parse(JSON.stringify(value));
function build({path='/play.html',storage=new Map(),parent=null,language='en',referrer=''}={}){
  const listened=new Map(),dListeners=new Map(),elements=[],posted=[],cookieWrites=[];
  let stamp=0,locale=language,requested=language;
  function el(tag){
    const obj={
      tag,attrs:{},children:[],contentWindow:null,style:{},
      querySelector(key){return this.childByKey[key] ||= el('button');},childByKey:{},
      setAttribute(k,v){this.attrs[k]=v;},
      append(ne){this.children.push(ne);elements.push(ne);},
      replaceChildren(...ch){this.children=ch;},
      remove(){this.removed=true;},
      focus(){},
      addEventListener(){},
    };
    if(tag==='iframe')obj.contentWindow={postMessage:(msg,where)=>posted.push([plain(msg),where])};
    return obj;
  }
  const body=el('body');
  const document={
    body,head:el('head'),cookie:'',referrer,documentElement:el('html'),readyState:'complete',
    baseURI:origin+path,
    createElement:el,querySelector:()=>null,addEventListener:(k,v)=>dListeners.set(k,v)
  };
  Object.defineProperty(document,'cookie',{get:()=>['_ga_ABC=random','game=yes'].join('; '),set:v=>cookieWrites.push(v)});
  const ctx={
    URL,document, location:new URL(origin+path),
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    addEventListener:(k,v)=>listened.set(k,v),
    performance:{now:()=>++stamp},setTimeout,
    WKLocale:{get:()=>locale,preferred:()=>requested}
  };
  ctx.window=ctx;ctx.parent=parent||ctx;
  vm.createContext(ctx);
  vm.runInContext(load('wk-metrics-schema.js'),ctx);
  const execute=which=>vm.runInContext(load(which),ctx);
  const receive=(name,msg)=>listened.get(name)?.(msg);
  const frame=()=>elements.findLast(x=>x.tag==='iframe');
  const ready=(src=frame()?.contentWindow, from=origin)=>{
    receive('message',{source:src,origin:from,data:{scope:'wk-metrics-v1',type:'ready'}});
  };
  const choose=value=>elements.find(x=>x.id==='wk-metrics-preferences').querySelector('[data-wk-metrics-'+value+']').onclick();
  const eventList=()=>posted.map(([entry])=>[entry.name,entry.values]).filter(([n])=>n);
  return {ctx,execute,receive,frame,ready,choose,eventList,posted,elements,storage,cookieWrites,setLocale:(a,b=a)=>{locale=a;requested=b}};
}
const career=(extra={})=>({name:'Person who must never leave the browser',club:'Secret club',career:{trophies:60},season:1,week:0,...extra});

test('no tag or event before explicit permission; no backfill; revocation stops and forgets pending metrics',()=>{
  const t=build();t.execute('wk-analytics.js');
  const state=career();t.ctx.WKAnalytics.bind(()=>state);
  t.ctx.WKAnalytics.start(state);t.ctx.WKAnalytics.firstSeason(state);t.ctx.WKAnalytics.managerVote();
  assert.equal(t.frame(),undefined);
  assert.deepEqual(t.eventList(),[]);
  t.choose('deny');assert.equal(t.frame(),undefined);
  t.choose('allow');assert.ok(t.frame());
  assert.ok(!t.frame().src.includes('#'));
  assert.equal(t.frame().referrerPolicy,'no-referrer');
  t.ready(t.frame().contentWindow,'https://other.example');assert.deepEqual(t.eventList(),[]);
  t.ready({},origin);assert.deepEqual(t.eventList(),[]);
  t.ready();
  assert.deepEqual(t.eventList(),[
    ['page_view',{page:'play'}],['gameplay_language',{game_language:'en',game_mode:'career'}]
  ]);
  t.choose('deny');assert.equal(t.frame().removed,true);
  t.ctx.WKAnalytics.finish(state);t.ctx.WKAnalytics.managerVote();
  assert.equal(t.eventList().length,2);
  assert.ok(t.cookieWrites.every(x=>!x.startsWith('game=')));
  assert.equal(t.storage.get('wk_analytics_choice_v1'),'deny');
});
test('embedded play reports actual language, fixed fields and milestones once across reload',async()=>{
  const shared=new Map([['wk_analytics_choice_v1','allow']]);
  const host=build({path:'/play.html#duel=invite-secret',storage:shared,referrer:'https://m.youtube.com/watch?v=private'});host.execute('wk-analytics.js');host.ready();
  const src=build({path:'/wonderkid.html#score=private',parent:host.ctx,storage:shared});src.execute('wk-analytics.js');
  const run=career({duel:{seed:'badcaffe',seat:1,mode:'own',length:'sprint'},partnerName:'Never sent'});
  src.ctx.WKAnalytics.bind(()=>run);
  assert.equal(src.frame(),undefined);
  src.setLocale('en','pt-BR');
  src.ctx.WKAnalytics.start(run);
  assert.equal(host.eventList().length,1);
  src.setLocale('pt-BR');
  await new Promise(r=>setTimeout(r,75));
  src.ctx.WKAnalytics.firstSeason(run);src.ctx.WKAnalytics.firstSeason(run);
  src.ctx.WKAnalytics.moment('watch','league_finale');src.ctx.WKAnalytics.moment('skip','league_finale');
  src.ctx.WKAnalytics.moment('skip','league_finale');src.ctx.WKAnalytics.moment('watch','Never sent');
  host.ctx.WKAnalytics.accept('mode_started',{game_language:'en',game_mode:'career',name:'Private name'});
  src.ctx.WKAnalytics.finish(run);
  const reopened=build({path:'/wonderkid.html',parent:host.ctx,storage:shared,language:'pt-BR'});reopened.execute('wk-analytics.js');
  const clone=career({duel:{...run.duel}});
  reopened.ctx.WKAnalytics.bind(()=>clone);
  reopened.ctx.WKAnalytics.language();reopened.ctx.WKAnalytics.finish(clone);reopened.ctx.WKAnalytics.firstSeason(clone);
  const metrics=host.eventList();
  const pt={game_language:'pt-BR',game_mode:'duel',duel_length:'sprint',duel_format:'own'};
  assert.deepEqual(metrics,[
    ['page_view',{page:'play',referral:'youtube'}],['mode_started',pt],['gameplay_language',pt],['season_one_finished',pt],
    ['moment_interaction',{...pt,moment_action:'watch',moment_kind:'league_finale'}],
    ['moment_interaction',{...pt,moment_action:'skip',moment_kind:'league_finale'}],
    ['mode_started',{game_language:'en',game_mode:'career'}],['career_finished',pt]
  ]);
  assert.doesNotMatch(JSON.stringify(host.posted),/badcaffe|invite-secret|private|Person who|Secret club|Never sent/i);
});
test('transport ignores unsolicited messages and sends only synthetic URLs and known values',()=>{
  const parent={postMessage(){}};
  const t=build({path:'/wk-analytics-frame.html?malicious=entry',parent});
  t.execute('wk-analytics-frame.js');
  const send=(name,values,from=origin,src=parent)=>t.receive('message',{origin:from,source:src,data:{scope:'wk-metrics-v1',type:'event',name,values}});
  send('mode_started',{game_language:'de',game_mode:'career'});
  send('page_view',{page:'play'},'https://invalid.example');
  assert.deepEqual(plain(t.ctx.dataLayer),[]);
  send('page_view',{page:'play',referral:'youtube',page_location:'https://leak.invalid/#secret'});
  send('mode_started',{game_language:'de',game_mode:'career',player:'Secret'});
  const q=plain(Array.from(t.ctx.dataLayer,e=>Array.from(e)));
  assert.equal(q[0][2].analytics_storage,'denied');
  assert.equal(q[1][2].analytics_storage,'granted');
  assert.equal(q[3][2].send_page_view,false);
  assert.equal(q[3][2].allow_google_signals,false);
  assert.equal(q[4][2].page_location,origin+'/play.html');
  assert.equal(q[5][2].page_location,origin+'/play.html');
  assert.equal(q[5][2].page_referrer,'https://www.youtube.com/');
  assert.doesNotMatch(JSON.stringify(q),/leak|malicious|Secret/);
  t.receive('message',{origin,source:parent,data:{scope:'wk-metrics-v1',type:'stop'}});
  send('career_finished',{game_language:'de',game_mode:'career'});
  assert.equal(t.ctx.dataLayer.length,6);
  assert.equal(t.ctx['ga-disable-G-NDSWDGZ3Z3'],true);
});
