/* V1.4 Village life: local, deterministic seasonal festivals and resident commissions.
 * No network, separate from shipment orders; reward transactions committed by the host. */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.FarmProgressionV14=factory();
})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION=1, DAYS_PER_SEASON=7, MAX_COUNT=Number.MAX_SAFE_INTEGER;
const METRICS=["collected","sold","earned","eggs"];
const SEASONS=[
  {name:"春",label:"春芽丰收节",icon:"🌷",resident:"花匠小棠",line:"新芽正好，把收获的喜悦带给小镇吧！",metric:"collected",target:35,coins:300,credits:2,task:"本季累计收集 35 件新产物"},
  {name:"夏",label:"夏日露天市集",icon:"☀",resident:"集市阿禾",line:"市集开张啦，乡亲们正等着新鲜商品呢！",metric:"sold",target:28,coins:350,credits:2,task:"本季累计实际送达 28 件商品"},
  {name:"秋",label:"金秋金穗庆典",icon:"🌾",resident:"风车爷爷",line:"丰收也意味着新的希望，慢慢把庄园经营起来吧。",metric:"earned",target:4500,coins:400,credits:3,task:"本季累计商品到账 4500 金币"},
  {name:"冬",label:"冬日暖心仓",icon:"❄",resident:"杂货店晴姨",line:"寒冬里送来的每份农产品，都是小镇的温暖。",metric:"sold",target:35,coins:450,credits:3,task:"本季累计实际送达 35 件商品"}
];
const COMMISSIONS=[
  {label:"新鲜采购",resident:"集市阿禾",icon:"🧺",line:"今天的摊位缺点新鲜农产品，可别着急，收获了就来找我。",metric:"collected",target:8,coins:80,credits:0,task:"本日新收集 8 件产物"},
  {label:"乡间午餐",resident:"杂货店晴姨",icon:"🥚",line:"邻居们想烤一篮小点心，请帮忙收集些鸡蛋。",metric:"eggs",target:5,coins:60,credits:0,task:"本日新收集 5 枚鸡蛋"},
  {label:"集市来客",resident:"集市阿禾",icon:"🛒",line:"商场的客人不少，请带上一批新货过去。",metric:"sold",target:6,coins:100,credits:0,task:"本日实际送达 6 件商品"},
  {label:"小镇日常",resident:"花匠小棠",icon:"🌱",line:"好天气也需要一份勤劳的收获，愿你的庄园越来越热闹。",metric:"collected",target:10,coins:100,credits:0,task:"本日新收集 10 件产物"}
];
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj||{},k);
const n=x=>typeof x==="number"&&Number.isFinite(x)?Math.min(MAX_COUNT,Math.max(0,Math.floor(x))):0;
const safeAdd=(a,b)=>Math.min(MAX_COUNT,n(a)+n(b));
const sum=(obj)=>Object.values(obj&&typeof obj==="object"?obj:{}).reduce(safeAdd,0);
const baseline=raw=>Object.fromEntries(METRICS.map(k=>[k,n(raw?.[k])]));
const blank=()=>({id:0,start:baseline(null),claimed:false});
function cleanWindow(raw,maxId){
  if(!raw||typeof raw!=="object")return blank();
  const id=Math.min(maxId,n(raw.id));
  if(id===0)return blank();
  return {id,start:baseline(raw.start),claimed:raw.claimed===true};
}
function normalize(raw){
  const p=raw&&typeof raw==="object"&&raw.version===VERSION?raw:{};
  const day=n(p.day);
  const seasonId=day?Math.floor((day-1)/DAYS_PER_SEASON)+1:0;
  const d=cleanWindow(p.daily,day),s=cleanWindow(p.season,seasonId);
  // Keep a claimed marker only for its original window; never invent a completed new one.
  return {version:VERSION,day,daily:d,season:s,dailyClaims:n(p.dailyClaims),seasonClaims:n(p.seasonClaims)};
}
function metrics(state){const st=state?.stats||{};return {collected:sum(st.collected),sold:sum(st.sold),earned:n(st.earned),eggs:n(st.collected?.egg)};}
function calendar(day){
  day=Math.max(1,n(day));
  const id=Math.floor((day-1)/DAYS_PER_SEASON)+1,index=(id-1)%SEASONS.length;
  return {id,index,year:Math.floor((id-1)/SEASONS.length)+1,dayOfSeason:(day-1)%DAYS_PER_SEASON+1,day,daysLeft:DAYS_PER_SEASON-(day-1)%DAYS_PER_SEASON};
}
function clock(state,core){
  if(!state||!core||state.level!==core.sandboxIndex)return null;
  const day=n(core.clockInfo(state)?.day);
  return day>=1?calendar(day):null;
}
function observe(raw,state,core){
  const p=normalize(raw),active=clock(state,core);
  if(!active||active.day<p.day)return {progression:p,changed:false,active,rollback:!!active&&active.day<p.day};
  const values=metrics(state);
  let changed=p.day!==active.day;
  if(active.day>p.day)p.day=active.day;
  if(p.daily.id!==active.day){p.daily={id:active.day,start:{...values},claimed:false};changed=true}
  if(p.season.id!==active.id){p.season={id:active.id,start:{...values},claimed:false};changed=true}
  return {progression:p,changed,active,rollback:false};
}
function taskState(raw,state,core){
  const obs=observe(raw,state,core),p=obs.progression,c=obs.active;
  if(!c||obs.rollback)return {...obs,tasks:[]};
  const values=metrics(state),season=SEASONS[c.index],daily=COMMISSIONS[(c.day-1)%COMMISSIONS.length];
  const task=(kind,def,record)=>{
    const amount=Math.max(0,values[def.metric]-n(record.start[def.metric]));
    return {kind,id:record.id,...def,progress:Math.min(def.target,amount),done:amount>=def.target,claimed:record.claimed,canClaim:!record.claimed&&amount>=def.target};
  };
  return {...obs,tasks:[task("daily",daily,p.daily),task("season",season,p.season)]};
}
function claim(raw,state,core,kind){
  // An unseen or replaced window cannot be claimed; only an already observed baseline can qualify.
  if(kind!=="daily"&&kind!=="season")return {ok:false,reason:"未知委托。"};
  const before=normalize(raw),res=taskState(before,state,core),task=res.tasks.find(t=>t.kind===kind);
  if(!task||res.rollback)return {ok:false,reason:"仅在正常自由经营存档中可领取。"};
  const old=before[kind];
  if(old.id!==task.id||!old.id)return {ok:false,reason:"新活动已开始，请先查看任务。",progression:res.progression};
  if(task.claimed)return {ok:false,reason:"这份奖励已经领取过了。"};
  if(!task.canClaim)return {ok:false,reason:"尚未满足委托条件。"};
  const p=res.progression;p[kind].claimed=true;
  if(kind==="daily")p.dailyClaims=safeAdd(p.dailyClaims,1);else p.seasonClaims=safeAdd(p.seasonClaims,1);
  return {ok:true,kind,id:task.id,progression:p,coins:task.coins,credits:task.credits,message:task.resident+"：谢谢你的帮助！奖励已到账 +" +task.coins+" 金币"+(task.credits?" · +"+task.credits+" 研究币":"")};
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
function nameLabel(v){return typeof v==="string"&&v.trim()?v.trim().slice(0,30):"庄园主";}
function ui(raw,state,core,nickname,notice=""){
  const res=taskState(raw,state,core);
  if(!res.active)return '<section class="farm-prog"><h3>晴野居民与季节</h3><p>居民与季节活动仅在自由经营庄园开放，闯关模式保持原来的玩法。</p></section>';
  if(res.rollback)return '<section class="farm-prog"><h3>晴野居民与季节</h3><p>经营日历早于本地活动记录。为避免重复领取，恢复到第 '+res.progression.day+' 天后继续活动。</p></section>';
  const cal=res.active,season=SEASONS[cal.index],name=esc(nameLabel(nickname));
  const taskHtml=t=>'<article class="fp-card fp-'+t.kind+'"><div class="fp-head"><span class="fp-icon" aria-hidden="true">'+t.icon+'</span><div><small>'+(t.kind==="daily"?"今日居民委托":"本季限时节庆")+'</small><h3>'+esc(t.label)+'</h3></div><b>'+ (t.claimed?"已完成":t.done?"可领奖":"进行中") +'</b></div><blockquote><strong>'+esc(t.resident)+'</strong><p>'+name+'，'+esc(t.line)+'</p></blockquote><div class="fp-task"><strong>'+esc(t.task)+'</strong><span>'+t.progress+' / '+t.target+'</span></div><progress max="'+t.target+'" value="'+t.progress+'" aria-label="'+esc(t.task)+'"></progress><div class="fp-foot"><span>奖励 <b>+'+t.coins+' 金币</b>'+(t.credits?' · +'+t.credits+' 研究币':'')+'</span><button class="fp-claim" type="button" data-fp-claim="'+t.kind+'" '+(t.canClaim?'':'disabled')+'>'+ (t.claimed?"已领取":t.done?"领取奖励":"继续经营") +'</button></div></article>';
  return '<section class="farm-prog" aria-label="居民委托和节庆"><div class="fp-season fp-season-'+cal.index+'"><div class="fp-season-icon" aria-hidden="true">'+season.icon+'</div><div><small>晴野日历 · 第 '+cal.year+' 年</small><h2>'+season.name+'季 · '+esc(season.label)+'</h2><p>第 '+cal.dayOfSeason+' / '+DAYS_PER_SEASON+' 日 · 剩余 '+cal.daysLeft+' 个经营日</p></div></div><p class="fp-note">每个经营日一个委托，每 7 个经营日轮换一次季节。目标按新收获、实际送达或到账记录统计；不会取走库存，也不会补发已过期奖励。</p><div class="fp-grid">'+res.tasks.map(taskHtml).join("")+'</div><div class="fp-counter">居民委托已完成 <b>'+res.progression.dailyClaims+'</b> 次 · 节庆活动已完成 <b>'+res.progression.seasonClaims+'</b> 次</div><div class="fp-feedback" role="status" aria-live="polite">'+esc(notice)+'</div></section>';
}
function bind(root,options){
  const {getState,getProgression,getName,core,onUpdate,onClaim}=options;
  let busy=false;
  const update=(notice="")=>{
    let current=getProgression(),o=observe(current,getState(),core);
    if(o.changed&&typeof onUpdate==="function"){onUpdate(o.progression);current=getProgression()}
    root.innerHTML=ui(current,getState(),core,getName?.(),notice);
    for(const b of root.querySelectorAll("[data-fp-claim]"))b.addEventListener("click",()=>{
      // Claim is deliberately synchronous: write progression and increment balances in one host transaction.
      if(busy)return;busy=true;
      try{
        const result=claim(getProgression(),getState(),core,b.dataset.fpClaim);
        if(!result.ok){if(result.progression)onUpdate?.(result.progression);update(result.reason);return}
        if(typeof onClaim!=="function"||onClaim(result)!==true){update("奖励尚未保存，请稍后重试。");return}
        update(result.message);
      }finally{busy=false}
    });
  };
  update();return {refresh:update};
}
return {VERSION,DAYS_PER_SEASON,normalize,calendar,metrics,observe,taskState,claim,ui,bind};
});
