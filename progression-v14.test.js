"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const P=require("./dist/progression-v14.js"),C=require("./dist/engine.js");
const rng=()=>.5;
function farm(day=1){const s=C.newGame(C.sandboxIndex,rng);s.dayClock=(day-1)*C.DAY_SECONDS;return s}
function begin(s){return P.observe(null,s,C).progression}
test("calendar rotates each seven days and four seasons form a year",()=>{assert.equal(P.calendar(1).index,0);assert.equal(P.calendar(7).daysLeft,1);assert.equal(P.calendar(8).index,1);assert.equal(P.calendar(22).index,3);assert.equal(P.calendar(29).year,2);assert.equal(P.calendar(29).index,0);});
test("existing player statistics are not counted retroactively",()=>{const s=farm(11);s.stats.collected.egg=1000;s.stats.sold.egg=1000;const p=begin(s);for(const t of P.taskState(p,s,C).tasks)assert.equal(t.progress,0);assert.equal(P.observe(p,s,C).changed,false);});
test("daily milestone claims once, not on incomplete or unopened records",()=>{const s=farm();const p=begin(s);s.stats.collected.egg=7;assert.equal(P.claim(p,s,C,"daily").ok,false);s.stats.collected.egg=8;const result=P.claim(p,s,C,"daily");assert.equal(result.ok,true);assert.equal(result.coins,80);assert.equal(result.progression.dailyClaims,1);assert.equal(result.progression.daily.claimed,true);assert.equal(P.claim(result.progression,s,C,"daily").ok,false);assert.equal(P.claim(null,s,C,"daily").ok,false);});
test("day change takes new baseline but keeps the season task and cumulative claims",()=>{const s=farm();let p=begin(s);s.stats.collected.egg=8;p=P.claim(p,s,C,"daily").progression;s.dayClock=C.DAY_SECONDS;p=P.observe(p,s,C).progression;const tasks=P.taskState(p,s,C).tasks;assert.equal(tasks[0].label,"乡间午餐");assert.equal(tasks[0].progress,0);assert.equal(tasks[1].progress,8);assert.equal(p.dailyClaims,1);s.stats.collected.egg=13;assert.equal(P.claim(p,s,C,"daily").ok,true);});
test("season milestone claims once and rotates into a new window",()=>{const s=farm();let p=begin(s);s.stats.collected.egg=35;const result=P.claim(p,s,C,"season");assert.equal(result.ok,true);assert.equal(result.credits,2);p=result.progression;assert.equal(P.claim(p,s,C,"season").ok,false);s.dayClock=7*C.DAY_SECONDS;s.stats.sold.egg=46;p=P.observe(p,s,C).progression;assert.equal(p.season.id,2);assert.equal(p.season.claimed,false);assert.equal(P.taskState(p,s,C).tasks[1].progress,0);s.stats.sold.egg+=28;assert.equal(P.claim(p,s,C,"season").ok,true);});
test("day-clock rollback cannot replay a claim",()=>{const s=farm(3);let p=begin(s);s.stats.sold.egg=6;p=P.claim(p,s,C,"daily").progression;s.dayClock=0;assert.equal(P.observe(p,s,C).rollback,true);assert.equal(P.claim(p,s,C,"daily").ok,false);assert.equal(P.observe(p,s,C).progression.day,3);});
test("campaign data never creates daily or season tasks",()=>{const s=C.newGame(0,rng);assert.equal(P.taskState(null,s,C).tasks.length,0);assert.equal(P.claim(null,s,C,"daily").ok,false);});
test("inactive windows cannot be back-claimed and no reward from counter decrease",()=>{const s=farm();let p=begin(s);s.stats.collected.egg=20;s.dayClock=C.DAY_SECONDS;assert.equal(P.claim(p,s,C,"daily").ok,false);p=P.observe(p,s,C).progression;s.stats.collected.egg=4;assert.equal(P.taskState(p,s,C).tasks[0].progress,0);});
test("invalid profile extension is normalized and does not poison the data",()=>{const p=P.normalize({version:1,day:-22,daily:{id:-1,start:{sold:"12"},claimed:true},seasonClaims:Infinity});assert.equal(p.day,0);assert.equal(p.daily.claimed,false);assert.equal(p.seasonClaims,0);assert.equal(P.normalize(JSON.parse(JSON.stringify(p))).version,1);});
test("nickname is HTML-escaped in resident dialogue",()=>{const s=farm(),html=P.ui(begin(s),s,C,'<img src=x onerror=alert(1)>');assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);assert.doesNotMatch(html,/<img src=x/);assert.match(html,/aria-live="polite"/);});
test("claimed reward uses real tracked counters, not coins or stock",()=>{const s=farm(),p=begin(s);s.coins+=1000000;s.stock.egg=1000000;assert.equal(P.claim(p,s,C,"daily").ok,false);assert.equal(P.claim(p,s,C,"season").ok,false);});
test("engine recollecting discarded items does not gain collection credit",()=>{const s=farm();const p=begin(s);s.stock.egg=5;assert.equal(C.dispatch(s,{type:"discard",kind:"egg",qty:5},rng),true);const d=s.drops.find(x=>x.discarded);const before=P.metrics(s).collected;const action=C.dispatch(s,{type:"collect",id:d.id,x:d.x,y:d.y},rng);assert.ok(action||P.metrics(s).collected===before);assert.equal(P.metrics(s).collected,before);assert.equal(P.claim(p,s,C,"daily").ok,false);});

test("bind commits a claim through the host exactly once even if the old button handler fires again",()=>{
  const s=farm(),profile={townProgression:begin(s)},handlers={};
  s.stats.collected.egg=8;
  let paid=0,updates=0;
  const host={innerHTML:"",querySelectorAll(){return ["daily","season"].map(kind=>({dataset:{fpClaim:kind},addEventListener(_,f){handlers[kind]=f}}));}};
  P.bind(host,{getState:()=>s,getProgression:()=>profile.townProgression,getName:()=>"本地玩家",core:C,onUpdate:p=>{profile.townProgression=p;updates++},onClaim:r=>{profile.townProgression=r.progression;s.coins+=r.coins;paid++;return true}});
  const old=handlers.daily;
  const before=s.coins;old();old();
  assert.equal(paid,1);assert.equal(s.coins,before+80);assert.equal(profile.townProgression.daily.claimed,true);
  assert.match(host.innerHTML,/已经领取过/);assert.equal(updates,0);
});