/* V6 animal health, overview attenuation and clinic regressions. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('./dist/engine.js'),rng=()=>.5;
function make(){const s=F.newGame(F.sandboxIndex,rng,{unlocked:17});s.nextWolf=s.nextHornet=null;s.coins=100000;s.animals=[];return s}
function tick(s,n,options={}){while(n>1e-8){const d=Math.min(n,30);F.update(s,d,rng,options);n-=d}}
function buy(s,kind,n=1){F.switchArea(s,F.zoneForAnimal(kind));for(let i=0;i<n;i++)assert.ok(F.dispatch(s,{type:'buy',kind},rng))}
function position(s){for(const a of s.animals){a.x=a.y=.5;a.target={x:.5,y:.5};a.hunger=100;a.nextProduce=999}}
function contact(s,z){assert.ok(F.spawnWolf(s,rng,z));const w=s.wolves.find(w=>F.zoneOf(w)===z);w.x=w.y=.5;w.age=0;w.bite=0;return w}
function build(s,id){const b=F.townInfo(s).buildings.find(x=>x.id===id);for(const [k,n] of Object.entries(b.materials))s.stock[k]=n;assert.ok(F.dispatch(s,{type:'townBuild',id},rng));tick(s,b.duration+.1);assert.equal(F.townInfo(s).buildings.find(x=>x.id===id).status,'complete')}
test('all five species have 100 HP, price-monotonic full-contact kill durations, nothing over fifteen seconds at full attack',()=>{
 const order=Object.entries(F.animals).sort((a,b)=>a[1].cost-b[1].cost).map(([k])=>k);assert.deepEqual(order,['chicken','sheep','bee','silkworm','cow']);
 let prior=0;for(const k of order){const duration=F.animalHealthRules[k].killSeconds;assert.ok(duration>prior&&duration<=15);prior=duration;const s=make();buy(s,k);position(s);const a=s.animals[0];assert.equal(a.health,100);assert.equal(a.lastDamageAt,null);
 contact(s,F.zoneForAnimal(k));tick(s,duration-.2);assert.equal(s.animals.length,1,k);assert.ok(a.health>0&&a.health<5,k+' HP '+a.health);tick(s,.2);assert.equal(s.animals.length,0,k);assert.equal(s.stats.lost,1);assert.equal(s.wolves.length,0);assert.equal(s.invasionGuard[F.zoneForAnimal(k)].unseenLossKinds[k],1)}
});
test('overview attackScale .3 applies only 30% contact damage and default detail resumes full speed',()=>{
 const normal=make(),slow=make();for(const s of [normal,slow]){buy(s,'chicken');position(s);contact(s,'farm')}
 tick(normal,2);tick(slow,2,{attackScale:.3});assert.ok(Math.abs(normal.animals[0].health-60)<1e-7);assert.ok(Math.abs(slow.animals[0].health-88)<1e-7);
 tick(slow,3,{attackScale:.3});assert.ok(Math.abs(slow.animals[0].health-70)<1e-7);assert.equal(slow.stats.lost,0);
 tick(slow,3.4);assert.equal(slow.animals.length,1);assert.ok(slow.animals[0].health>0);tick(slow,.2);assert.equal(slow.animals.length,0);assert.equal(slow.stats.lost,1);
 const capped=make();buy(capped,'cow');position(capped);contact(capped,'farm');tick(capped,24,{attackScale:.3});assert.equal(capped.wolves.length,0);assert.equal(capped.animals.length,1);assert.ok(capped.animals[0].health>50);assert.equal(capped.invasionGuard.farm.protectedUntil,0);
});
test('attack attenuation does not change pursuit or campaign damage rules; purchased guard still slows pursuit',()=>{
 const normal=make(),slow=make(),protectedFarm=make();for(const s of [normal,slow,protectedFarm]){buy(s,'chicken');position(s);const w=contact(s,'farm');w.x=.05;w.y=.5}
 assert.ok(F.dispatch(protectedFarm,{type:'automationBuy',kind:'dog',zone:'farm'},rng));
 tick(normal,1);tick(slow,1,{attackScale:.3});tick(protectedFarm,1);assert.ok(Math.abs(normal.wolves[0].x-slow.wolves[0].x)<1e-8);assert.ok(protectedFarm.wolves[0].x<normal.wolves[0].x);
 const c=F.newGame(5,rng,{unlocked:17});c.nextWolf=c.nextHornet=null;position(c);let w=contact(c,'farm');w.age=5;w.bite=3;const count=c.animals.length;F.update(c,.2,rng,{attackScale:.3});assert.equal(c.animals.length,count-1);
});
test('clinic is a real paid sixth building, requires market and only heals out of combat after five seconds',()=>{
 const s=make();let clinic=F.townInfo(s).buildings.find(b=>b.id==='clinic');assert.equal(F.townInfo(s).total,6);assert.equal(clinic.status,'empty');assert.equal(clinic.locked,true);assert.equal(F.dispatch(s,{type:'townBuild',id:'clinic'},rng),false);
 build(s,'market');clinic=F.townInfo(s).buildings.find(b=>b.id==='clinic');assert.equal(clinic.cost,8500);assert.equal(clinic.duration,180);assert.equal(clinic.locked,false);assert.equal(F.townInfo(s).effects.clinicHealing,0);
 for(const[k,n] of Object.entries(clinic.materials))s.stock[k]=n;let before=s.coins;assert.ok(F.dispatch(s,{type:'townBuild',id:'clinic'},rng));assert.equal(s.coins,before-clinic.cost);assert.equal(F.townInfo(s).effects.clinicHealing,0);tick(s,179.8);assert.equal(F.townInfo(s).effects.clinicHealing,0);tick(s,.3);assert.equal(F.townInfo(s).effects.clinicHealing,3);
 buy(s,'chicken');position(s);const a=s.animals[0];a.health=40;a.lastDamageAt=s.time;tick(s,4.8);assert.equal(a.health,40);tick(s,5.2);assert.ok(a.health>54&&a.health<56);let prior=a.health;const w=contact(s,'farm');tick(s,1);assert.ok(Math.abs(a.health-(prior-20))<1e-6,'no healing in contact');assert.ok(F.dispatch(s,{type:'capture',cage:'iron',x:w.x,y:w.y},rng));
 let injured=a.health;tick(s,4.8);assert.equal(a.health,injured);tick(s,30);assert.equal(a.health,100);
});
test('unseen species losses remain zone-specific, migrate accurately and preserve old unclassified totals',()=>{
 const s=make();buy(s,'chicken');buy(s,'bee');position(s);contact(s,'farm');contact(s,'garden');tick(s,10);
 assert.equal(s.invasionGuard.farm.unseenLosses,1);assert.deepEqual(s.invasionGuard.farm.unseenLossKinds,{chicken:1});assert.equal(s.invasionGuard.garden.unseenLosses,1);assert.deepEqual(s.invasionGuard.garden.unseenLossKinds,{bee:1});
 const restored=F.migrate(F.snapshot(s));assert.deepEqual(restored.invasionGuard.farm.unseenLossKinds,{chicken:1});assert.deepEqual(restored.invasionGuard.garden.unseenLossKinds,{bee:1});
 restored.invasionGuard.farm.unseenLosses=0;restored.invasionGuard.farm.unseenLossKinds={};const again=F.migrate(F.snapshot(restored));assert.equal(again.invasionGuard.farm.unseenLosses,0);assert.deepEqual(again.invasionGuard.farm.unseenLossKinds,{});assert.deepEqual(again.invasionGuard.garden.unseenLossKinds,{bee:1});
 const legacy=make();legacy.invasionGuard.farm.unseenLosses=3;delete legacy.invasionGuard.farm.unseenLossKinds;F.migrate(legacy);assert.equal(legacy.invasionGuard.farm.unseenLosses,3);assert.deepEqual(legacy.invasionGuard.farm.unseenLossKinds,{});
});
test('health, recent damage, six-building migration and a previously earned park trophy are persistent',()=>{
 const s=make();buy(s,'chicken',2);s.time=100;s.dayClock=100;s.animals[0].health=47.5;s.animals[0].lastDamageAt=98;delete s.animals[1].health;delete s.animals[1].lastDamageAt;
 for(const id of ['market','windmill','bridge','research','park'])s.town.buildings[id]={status:'complete',startedAt:1,endsAt:null,completedAt:90};delete s.town.buildings.clinic;s.town.trophies.founder=91;
 const restored=F.migrate(F.snapshot(s));assert.equal(restored.animals[0].health,47.5);assert.equal(restored.animals[0].lastDamageAt,98);assert.equal(restored.animals[1].health,100);assert.equal(restored.animals[1].lastDamageAt,null);assert.equal(F.townInfo(restored).total,6);assert.equal(F.townInfo(restored).completed,5);
 assert.equal(F.townInfo(restored).buildings.find(x=>x.id==='clinic').status,'empty');const founder=F.townInfo(restored).trophies.find(t=>t.id==='founder');assert.equal(founder.target,6);assert.equal(founder.earnedAt,91);assert.equal(founder.unlocked,true);
});


test('clinic prioritizes exactly one animal across both zones, with three immediately selectable strategies',()=>{
 const s=make();assert.equal(F.townInfo(s).clinic.priority,'low');assert.equal(F.townInfo(s).clinic.rate,0);assert.equal(F.townInfo(s).clinic.patient,null);
 assert.equal(F.dispatch(s,{type:'clinicPriority',priority:'value'},rng),false);build(s,'market');build(s,'clinic');
 buy(s,'chicken');buy(s,'cow');buy(s,'bee');position(s);
 const ch=s.animals.find(a=>a.kind==='chicken'),cow=s.animals.find(a=>a.kind==='cow'),bee=s.animals.find(a=>a.kind==='bee');
 ch.health=20;ch.lastDamageAt=s.time-10;cow.health=60;cow.lastDamageAt=s.time-20;bee.health=40;bee.lastDamageAt=s.time-5.1;
 assert.deepEqual(F.townInfo(s).clinic.patient,{kind:'chicken',id:ch.id,health:20,zone:'farm'});
 tick(s,1);assert.ok(Math.abs(ch.health-23)<1e-7);assert.equal(cow.health,60);assert.equal(bee.health,40);
 assert.ok(F.dispatch(s,{type:'clinicPriority',priority:'value'},rng));assert.equal(F.townInfo(s).clinic.patient.id,cow.id);
 tick(s,2);assert.ok(Math.abs(cow.health-66)<1e-7);assert.ok(Math.abs(ch.health-23)<1e-7);assert.equal(bee.health,40);
 assert.ok(F.dispatch(s,{type:'clinicPriority',priority:'recent'},rng));assert.equal(F.townInfo(s).clinic.patient.id,bee.id);
 tick(s,1);assert.ok(Math.abs(bee.health-43)<1e-7);assert.ok(Math.abs(ch.health-23)<1e-7);assert.ok(Math.abs(cow.health-66)<1e-7);
 assert.equal(F.dispatch(s,{type:'clinicPriority',priority:'bad'},rng),false);assert.equal(F.townInfo(s).clinic.priority,'recent');
 const restored=F.migrate(F.snapshot(s));assert.equal(F.townInfo(restored).clinic.priority,'recent');assert.equal(F.townInfo(restored).clinic.patient.kind,'bee');restored.town.clinicPriority='bad';F.migrate(restored);assert.equal(F.townInfo(restored).clinic.priority,'low');
});
test('clinic ordering uses stable ties, never treats combat/recent injury and total treatment rate never exceeds 3HP/s',()=>{
 const s=make();build(s,'market');build(s,'clinic');buy(s,'chicken',2);buy(s,'bee');position(s);
 const [a,b,c]=s.animals;for(const x of [a,b,c]){x.health=20;x.lastDamageAt=s.time-10}
 assert.equal(F.townInfo(s).clinic.patient.id,a.id);const before=[a,b,c].reduce((n,x)=>n+x.health,0);tick(s,2);
 assert.ok(Math.abs([a,b,c].reduce((n,x)=>n+x.health,0)-before-6)<1e-7,'one global 3HP/s slot');
 a.health=1;a.lastDamageAt=s.time-1;b.health=10;b.lastDamageAt=s.time-9;c.health=11;c.lastDamageAt=s.time-8;
 assert.equal(F.townInfo(s).clinic.patient.id,b.id,'recently hit low-HP animal is not eligible');
 const w=contact(s,'farm');assert.equal(F.townInfo(s).clinic.patient.id,c.id,'combat blocks entire contact area patients');assert.ok(F.dispatch(s,{type:'area',area:'farm'},rng));assert.ok(F.dispatch(s,{type:'capture',cage:'iron',x:w.x,y:w.y},rng));
 b.health=100;c.health=100;assert.equal(F.townInfo(s).clinic.patient,null);delete s.town.clinicPriority;F.migrate(s);assert.equal(F.townInfo(s).clinic.priority,'low');
});
