const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','wonderkid.html'),'utf8');
const ctx=vm.createContext({
  rnd:(a,b)=>(a+b)/2,
  pick:a=>a[0],
  clamp:(n,a,b)=>Math.min(b,Math.max(a,n))
});
vm.runInContext(html.slice(html.indexOf('function ageDeclineDelay'),html.indexOf('function simWeek()')),ctx);
function after(age,mode,traits=[]){
  ctx.S={age,attrs:{tec:90,pac:90,phy:90,men:90},traits,role:'star',training:'men',pot:98,tier:4};
  if(mode)ctx.S[mode]=true;
  ctx.trainingGain();
  return ctx.S.attrs;
}
test('three age-related losses start one season later, with unchanged intensity',()=>{
  assert.deepEqual(after(30),{tec:90,pac:90,phy:90,men:90});
  assert.equal(after(31).pac,89.375);
  assert.equal(after(33).phy,90);
  assert.equal(after(34).phy,89.45);
  assert.equal(after(35).tec,90);
  assert.equal(after(36).tec,89.7);
  for(let age=31;age<=38;age++)assert.deepEqual(after(age),after(age-1,'daily'));
});
test('Daily Challenge and Career Duel retain original age thresholds; late bloomers still grow',()=>{
  for (const mode of ['daily','duel']){
    assert.equal(after(29,mode).pac,90);
    assert.equal(after(30,mode).pac,89.375);
    assert.equal(after(33,mode).phy,89.45);
    assert.equal(after(35,mode).tec,89.7);
  }
  assert.ok(after(30,undefined,['late']).men>90);
});
