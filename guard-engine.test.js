/* V6 invasion protection regressions. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('./dist/engine.js'),rng=()=>.5;
function make(){const s=F.newGame(F.sandboxIndex,rng,{unlocked:17});s.nextWolf=s.nextHornet=null;s.coins=99999;return s}
function tick(s,n,r=rng){while(n>1e-8){const d=Math.min(n,30);F.update(s,d,r);n-=d}}
function herd(s,kind,n){F.switchArea(s,F.zoneForAnimal(kind));for(let i=0;i<n;i++)assert.ok(F.dispatch(s,{type:'buy',kind},rng))}
function gathering(s){for(const a of s.animals){a.x=a.y=.5;a.target={x:.5,y:.5};a.hunger=100;a.produce=0;a.nextProduce=999}}
function poised(s,z){assert.ok(F.spawnWolf(s,rng,z));const w=s.wolves.find(w=>F.zoneOf(w)===z);w.x=w.y=.5;w.age=5;w.bite=3;return w}
function lossWindow(s,z){return s.invasionGuard[z].protectedUntil-s.time}
test('small endless herd loses at most one animal and retreat is not a capture payout',()=>{
 const s=make();gathering(s);poised(s,'farm');const n=s.animals.length,coins=s.coins;
 tick(s,5);assert.equal(s.animals.length,n-1);assert.equal(s.wolves.length,0);assert.equal(s.stats.lost,1);assert.equal(s.stats.captured,0);assert.equal(s.drops.length,0);assert.equal(s.coins,coins);
 assert.ok(Math.abs(lossWindow(s,'farm')-100)<1e-7);assert.equal(s.invasionGuard.garden.protectedUntil,0);assert.equal(F.spawnWolf(s,rng,'farm'),false);
 assert.ok(s.events.some(e=>e.kind==='danger'&&e.retreated));assert.ok(s.events.every(e=>!Object.hasOwn(e,'protectedUntil')));
 tick(s,20);assert.equal(s.stats.lost,1);
});
test('large herd caps at two losses, cumulative purchase value extends protection but never past 330 seconds',()=>{
 const s=make();s.animals=[];herd(s,'cow',2);herd(s,'chicken',7);gathering(s);for(const a of s.animals.filter(a=>a.kind==='cow'))a.health=1;poised(s,'farm');F.update(s,.2,rng);
 assert.equal(s.animals.length,8);assert.equal(s.stats.lost,1);assert.equal(s.wolves.length,1);assert.equal(s.invasionGuard.farm.wave.losses,1);assert.equal(s.invasionGuard.farm.wave.lossCoins,1800);assert.equal(s.invasionGuard.farm.wave.maxLosses,2);assert.ok(Math.abs(lossWindow(s,'farm')-270)<1e-7);
 tick(s,.2);assert.equal(s.animals.length,7);assert.equal(s.stats.lost,2);assert.equal(s.wolves.length,0);assert.equal(s.invasionGuard.farm.wave,null);
 assert.ok(lossWindow(s,'farm')<=330&&lossWindow(s,'farm')>329.5);assert.equal(F.spawnWolf(s,rng,'farm'),false);
});
test('protected next spawn schedules are postponed exactly to expiry, including night fast-forward',()=>{
 const s=make();gathering(s);s.dayClock=360;s.nextWolf=12;s.nextHornet=null;s.invasionGuard.farm.protectedUntil=30;
 const plan=F.beginNightSkip(s),result=F.advanceNightSkip(s,plan,3,rng);
 assert.equal(result.interrupted,true);assert.equal(result.zone,'farm');assert.ok(Math.abs(s.time-30)<1e-7);assert.equal(s.wolves.length,1);assert.ok(s.wolves[0].age<=.21);
 assert.ok(Math.abs(s.nextWolf-390)<1e-7);
});
test('actual loss adjusts a future spawn and restarts naturally after the hidden recovery window',()=>{
 const s=make();s.animals=[];herd(s,'sheep',2);gathering(s);s.nextWolf=20;poised(s,'farm');tick(s,8);
 assert.equal(s.stats.lost,1);assert.ok(Math.abs(lossWindow(s,'farm')-155)<1e-7);assert.equal(s.nextWolf,s.invasionGuard.farm.protectedUntil);
 s.animals[0].hunger=100;s.animals[0].nextProduce=999;tick(s,120);assert.equal(s.wolves.length,0);assert.equal(F.spawnWolf(s,rng,'farm'),false);
 const due=s.invasionGuard.farm.protectedUntil,r=F.update(s,40,rng,{stopOnInvasion:true});assert.ok(r.invader);assert.ok(Math.abs(s.time-due)<1e-7);assert.equal(s.wolves.length,1);
});
test('protection is per-zone; a second active invasion is rejected, capture alone opens no recovery period',()=>{
 const s=make();herd(s,'bee',1);gathering(s);poised(s,'farm');assert.ok(F.spawnWolf(s,rng,'garden'));assert.equal(F.spawnWolf(s,rng,'garden'),false);
 tick(s,5);assert.equal(s.wolves.filter(w=>w.kind==='wolf').length,0);assert.equal(s.wolves.filter(w=>w.kind==='hornet').length,1);assert.equal(s.invasionGuard.garden.protectedUntil,0);assert.ok(s.invasionGuard.farm.protectedUntil>0);
 const h=s.wolves.find(w=>w.kind==='hornet');F.switchArea(s,'garden');assert.ok(F.dispatch(s,{type:'capture',cage:'iron',x:h.x,y:h.y},rng));assert.equal(s.invasionGuard.garden.protectedUntil,0);assert.equal(F.spawnWolf(s,rng,'farm'),false);
 assert.ok(F.spawnWolf(s,rng,'garden'));assert.equal(s.wolves.length,1);
});
test('no-loss timeout and missed or successful cage do not create protection',()=>{
 const s=make();assert.ok(F.spawnWolf(s,rng,'farm'));const w=s.wolves[0];w.age=23.9;w.bite=0;F.update(s,.2,rng);assert.equal(s.wolves.length,0);assert.equal(s.stats.lost,0);assert.equal(s.invasionGuard.farm.protectedUntil,0);
 assert.ok(F.spawnWolf(s,rng,'farm'));const w2=s.wolves[0];assert.ok(F.dispatch(s,{type:'capture',cage:'wood',x:w2.x,y:w2.y},()=>.99));assert.equal(s.invasionGuard.farm.protectedUntil,0);assert.equal(s.wolves.length,1);F.update(s,.5,rng);assert.ok(F.dispatch(s,{type:'capture',cage:'wood',x:w2.x,y:w2.y},()=>.01));assert.equal(s.wolves.length,0);assert.equal(s.invasionGuard.farm.protectedUntil,0);
 s.nextWolf=s.time+.1;F.update(s,.2,rng);assert.equal(s.wolves.length,1);
});
test('mid-invasion wave and independent protection timers persist without refreshing or granting extra losses',()=>{
 const s=make();s.animals=[];herd(s,'cow',2);herd(s,'chicken',7);gathering(s);for(const a of s.animals.filter(a=>a.kind==='cow'))a.health=1;poised(s,'farm');F.update(s,.2,rng);
 const until=s.invasionGuard.farm.protectedUntil,c=s.coins;const saved=F.migrate(F.snapshot(s));
 assert.equal(saved.coins,c);assert.equal(saved.invasionGuard.farm.protectedUntil,until);assert.equal(saved.invasionGuard.farm.wave.losses,1);assert.equal(saved.invasionGuard.farm.wave.lossCoins,1800);
 tick(saved,.2);assert.equal(saved.stats.lost,2);assert.equal(saved.wolves.length,0);assert.ok(lossWindow(saved,'farm')>329);
 const again=F.migrate(F.snapshot(saved));assert.equal(again.invasionGuard.farm.protectedUntil,saved.invasionGuard.farm.protectedUntil);assert.equal(F.spawnWolf(again,rng,'farm'),false);
 const legacy=make();legacy.coins=1234;legacy.stock={egg:6};delete legacy.invasionGuard;F.migrate(legacy);assert.equal(legacy.coins,1234);assert.deepEqual(legacy.stock,{egg:6});assert.equal(legacy.invasionGuard.farm.protectedUntil,0);assert.equal(legacy.invasionGuard.garden.protectedUntil,0);
});
test('campaign invader can cause one loss and remains catchable',()=>{
 const s=F.newGame(5,rng,{unlocked:17});s.nextWolf=s.nextHornet=null;gathering(s);const n=s.animals.length;
 poised(s,'farm');F.update(s,.2,rng);assert.equal(s.animals.length,n-1);assert.equal(s.wolves.length,1);assert.equal(s.invasionGuard,null);
 tick(s,3.2);assert.equal(s.animals.length,n-1);assert.equal(s.wolves.length,1);assert.equal(s.stats.lost,1);
});
test('synthetic older multi-invader save shares a single zone wave cap, not a cap per creature',()=>{
 const s=make();gathering(s);s.animals[0].health=1;s.wolves.push({id:s.nextId++,kind:'wolf',zone:'farm',x:.5,y:.5,age:5,bite:3},{id:s.nextId++,kind:'wolf',zone:'farm',x:.5,y:.5,age:5,bite:3});
 delete s.invasionGuard;F.migrate(s);F.update(s,.2,rng);
 assert.equal(s.stats.lost,1);assert.equal(s.animals.length,1);assert.equal(s.wolves.length,0);assert.ok(s.invasionGuard.farm.protectedUntil>0);
});
test("unseen invasion loss is retained after retreat and migration without exposing a protection timer",()=>{const s=make();gathering(s);poised(s,"farm");tick(s,5);assert.equal(s.wolves.length,0);assert.equal(s.invasionGuard.farm.unseenLosses,1);const restored=F.migrate(F.snapshot(s));assert.equal(restored.invasionGuard.farm.unseenLosses,1);assert.equal(restored.invasionGuard.garden.unseenLosses,0)});
