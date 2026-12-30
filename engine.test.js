/* Deterministic gameplay regression tests. Run: node --test engine.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('./dist/engine.js');

const rng = () => .5;
const action = (s,type,options={}) => {if(type==="buy")F.switchArea(s,F.zoneForAnimal(options.kind));if(type==="build"||type==="process")F.switchArea(s,F.zoneForFactory(options.kind));return F.dispatch(s,{type,...options},rng);};
const make = (level=F.sandboxIndex) => F.newGame(level, rng, {unlocked:17});
const advance = (s,time) => { while(time>0){const dt=Math.min(time,1);F.update(s,dt,rng);time-=dt;} };
const spawnDrop = (s,kind,x=.5,y=.5) => { const id=s.nextId++;s.drops.push({id,kind,x,y,age:0});return id;};
const addWolf = (s,x=.5,y=.5) => {const id=s.nextId++;s.wolves.push({id,kind:'wolf',x,y,age:0,bite:0});return id;};
const amounts = (s) => JSON.parse(JSON.stringify(s.stock));

test('water refill costs coins only if not full; six grass placements exhaust water',()=>{
  const s=make();s.coins=200;
  assert.equal(s.water,6);assert.equal(action(s,'refill'),false);assert.equal(s.coins,200);
  for(let i=0;i<6;i++) assert.equal(action(s,'plant',{x:.1+(i%5)*.16,y:.15+Math.floor(i/5)*.16}),true);
  assert.equal(s.grass.length,6);assert.equal(s.water,0);
  assert.equal(action(s,'plant',{x:.8,y:.7}),false);
  assert.equal(action(s,'refill'),true);assert.equal(s.coins,180);assert.equal(s.water,6);
  assert.equal(action(s,'plant',{x:.1,y:.15}),false);assert.equal(s.water,6);
  s.coins=0;s.water=0;assert.equal(action(s,'refill'),false);assert.equal(s.water,0);
});
test('well upgrade increases capacity and costs money',()=>{
  const s=make();s.coins=1000;
  assert.equal(action(s,'upgrade',{kind:'wellLevel'}),true);
  assert.equal(F.wellCapacity(s),8);assert.equal(s.coins,600);
  s.water=1;assert.equal(action(s,'refill'),true);assert.equal(s.water,8);
  assert.equal(action(s,'upgrade',{kind:'wellLevel'}),false);s.coins=999999;for(let i=2;i<8;i++)assert.equal(action(s,'upgrade',{kind:'wellLevel'}),true);assert.equal(F.wellCapacity(s),20);assert.equal(action(s,'upgrade',{kind:'wellLevel'}),false);
});
test('animal purchases charge species cost and reject unaffordable animals',()=>{
  const s=make();s.coins=10000;const n=s.animals.length;
  for(const kind of Object.keys(F.animals)) {
    const c=s.coins;assert.equal(action(s,'buy',{kind}),true);assert.equal(s.coins,c-F.animals[kind].cost);
  }
  assert.equal(s.animals.length,n+5);s.coins=0;
  const c=s.coins;assert.equal(action(s,'buy',{kind:'cow'}),false);assert.equal(s.coins,c);
});
test('animals consume grass, regain hunger and produce species-specific goods over time',()=>{
  const s=make();s.animals=[];s.coins=10000;
  for(const kind of Object.keys(F.animals)) action(s,'buy',{kind});
  for(const a of s.animals) {a.x=.5;a.y=.5;a.hunger=50;}
  assert.equal(action(s,'plant',{x:.5,y:.5}),true);F.switchArea(s,'farm');assert.equal(action(s,'plant',{x:.5,y:.5}),true);
  advance(s,2);assert.ok(s.animals.some(a=>a.hunger>50));assert.ok(s.grass.length===0||s.grass[0].health<3);
  advance(s,70);
  for(const kind of ['egg','wool','milk']) assert.ok(s.drops.some(d=>d.kind===kind),kind+' did not drop');assert.ok(s.animals.some(a=>a.kind==='silkworm'&&a.carrying)||s.stations.silkworm[0]>0);assert.ok(s.stations.bee[0]>0||s.animals.some(a=>a.kind==='bee'&&a.carrying));assert.ok(!s.drops.some(d=>['honey','cocoon'].includes(d.kind)));
});
test('starved animals are removed and production stops at low hunger',()=>{
  const s=make();s.animals=s.animals.slice(0,1);const a=s.animals[0];a.hunger=1;a.produce=F.animals[a.kind].interval-.01;
  advance(s,3);assert.equal(s.animals.length,0);assert.equal(s.stats.lost,1);assert.equal(s.drops.length,0);
});
test('collect respects warehouse capacity in item weights; upgrade allows collection',()=>{
  const s=make();s.stockReplace=false;s.coins=1000;s.stock={egg:48};const id=spawnDrop(s,'milk');
  assert.equal(F.stockWeight(s),48);assert.equal(action(s,'collect',{id}),false);assert.ok(s.drops.some(d=>d.id===id));
  assert.equal(action(s,'upgrade',{kind:'warehouseLevel'}),true);assert.equal(F.capacity(s),76);
  assert.equal(action(s,'collect',{id}),true);assert.equal(s.stock.milk,1);assert.equal(F.stockWeight(s),50);
  assert.equal(s.stats.collected.milk,1);assert.equal(action(s,'collect',{id}),false);
});
test('factory must be unlocked; rejects missing input, builds and processes goods over time',()=>{
  const s=make();s.animals=[];s.coins=500;s.stock={egg:2};
  assert.equal(action(s,'process',{kind:'mill'}),false);
  assert.equal(action(s,'build',{kind:'mill'}),true);assert.equal(s.coins,250);
  assert.equal(action(s,'process',{kind:'mill'}),true);assert.equal(s.stock.egg,1);
  assert.equal(action(s,'process',{kind:'mill'}),false);
  advance(s,17);assert.equal(s.drops.filter(d=>d.kind==='flour').length,0);
  advance(s,2);const d=s.drops.find(d=>d.kind==='flour');assert.ok(d);
  assert.equal(action(s,'collect',{id:d.id}),true);assert.equal(s.stock.flour,1);
  assert.equal(action(s,'process',{kind:'bakery'}),false);
  s.coins=1000;assert.equal(action(s,'build',{kind:'bakery'}),true);
  assert.equal(action(s,'process',{kind:'bakery'}),true);assert.equal(s.stock.flour,undefined);
  advance(s,27);assert.ok(s.drops.some(d=>d.kind==='cake'));
});
test('factory upgrade increases batch output and shortens process duration',()=>{
  const s=make();s.coins=9999;s.stock={wool:3};s.animals=[];
  assert.equal(action(s,'build',{kind:'spinner'}),true);assert.equal(action(s,'build',{kind:'spinner'}),true);
  assert.equal(s.factory.spinner.level,2);assert.equal(action(s,'process',{kind:'spinner'}),true);
  assert.equal(s.stock.wool,1);assert.equal(s.factory.spinner.pending,2);
  assert.ok(s.factory.spinner.total<F.factories.spinner.seconds);
  assert.equal(action(s,'build',{kind:'spinner'}),false);
  advance(s,25);assert.equal(s.drops.filter(d=>d.kind==='yarn').length,2);
});
test('shipping debits stock immediately but credits sale only on arrival; second trip requires return',()=>{
  const s=make();s.coins=1000;s.stock={egg:4,milk:1};s.animals=[];
  const cargo={egg:4,milk:1};assert.equal(action(s,'ship',{cargo}),true);
  assert.deepEqual(amounts(s),{});assert.equal(s.coins,1000);assert.equal(s.truck.phase,'out');
  const v=4*F.items.egg.price+F.items.milk.price;
  advance(s,35.8);assert.equal(s.coins,1000);assert.equal(s.stats.earned,0);
  advance(s,.4);assert.equal(s.coins,1000+v);assert.equal(s.stats.earned,v);assert.equal(s.stats.sold.egg,4);assert.equal(s.truck.phase,'back');
  s.stock={egg:1};assert.equal(action(s,'ship',{cargo:{egg:1}}),false);
  advance(s,37);assert.equal(s.truck.phase,'idle');assert.equal(s.coins,1000+v);
  assert.equal(action(s,'ship',{cargo:{egg:1}}),true);
});
test('truck validates stock and weight; upgrade increases capacity and decreases trip duration',()=>{
  const s=make();s.coins=2000;s.stock={milk:11};s.animals=[];
  assert.equal(action(s,'ship',{cargo:{milk:7}}),false);assert.equal(s.stock.milk,11);
  assert.equal(action(s,'ship',{cargo:{milk:12}}),false);
  assert.equal(action(s,'ship',{cargo:{milk:-1}}),false);
  assert.equal(action(s,'ship',{cargo:{milk:1.5}}),false);
  assert.equal(action(s,'upgrade',{kind:'truckLevel'}),true);assert.equal(F.truckCapacity(s),20);
  assert.equal(action(s,'upgrade',{kind:'truckSpeed'}),true);
  assert.equal(action(s,'ship',{cargo:{milk:5}}),true);assert.equal(s.truck.left,F.tripSeconds(s));
  assert.equal(action(s,'upgrade',{kind:'truckSpeed'}),false);
  advance(s,F.tripSeconds(s)+.2);assert.equal(s.truck.phase,'back');
});
test('wooden cage has area limit, deterministic failure/success and cost',()=>{
  const s=make();s.coins=1000;const close=addWolf(s,.5,.5),far=addWolf(s,.95,.95);
  assert.equal(F.dispatch(s,{type:'capture',cage:'wood',x:.5,y:.5},()=>.99),true);
  assert.equal(s.coins,900);assert.ok(s.wolves.some(w=>w.id===close));F.update(s,.5,()=>.5);
  assert.equal(F.dispatch(s,{type:'capture',cage:'wood',x:.5,y:.5},()=>.0),true);
  assert.equal(s.coins,800);assert.equal(s.stats.captured,1);
  assert.ok(s.wolves.some(w=>w.id===far));assert.ok(!s.wolves.some(w=>w.id===close));
  assert.ok(s.drops.some(d=>d.kind==='wolf'));
});
test('iron cage always captures wolves within radius, misses outside, rejects insufficient coins',()=>{
  const s=make();s.coins=1200;const a=addWolf(s,.5,.5),b=addWolf(s,.65,.5),c=addWolf(s,.8,.5);
  assert.equal(F.dispatch(s,{type:'capture',cage:'iron',x:.5,y:.5},()=>.99),true);
  assert.equal(s.coins,700);assert.equal(s.stats.captured,2);assert.deepEqual(s.wolves.map(w=>w.id),[c]);
  assert.equal(action(s,'capture',{cage:'iron',x:.05,y:.05}),true);assert.equal(s.coins,200);assert.equal(s.stats.captured,2);
  assert.equal(action(s,'capture',{cage:'iron',x:.8,y:.5}),false);assert.equal(s.coins,200);assert.equal(s.wolves.length,1);
});
test('wolf spawns by schedule, hunts and causes animal loss',()=>{
  const s=F.newGame(2,rng);advance(s,54.6);assert.equal(s.wolves.length,0);
  advance(s,.6);assert.equal(s.wolves.length,1);assert.ok(s.events.some(e=>e.kind==='danger'));
  const w=s.wolves[0];s.animals.forEach(a=>{a.x=w.x;a.y=w.y;a.target={x:w.x,y:w.y}});
  w.age=5;w.bite=3;const n=s.animals.length;
  advance(s,.2);assert.equal(s.animals.length,n-1);assert.equal(s.stats.lost,1);
});
test('level 1 completion requires collection and actual delivered goods; gold rating and freeze',()=>{
  const s=F.newGame(0,rng);s.animals=[];
  for(let i=0;i<6;i++)assert.equal(action(s,'collect',{id:spawnDrop(s,'egg')}),true);
  assert.equal(s.complete,false);assert.equal(action(s,'ship',{cargo:{egg:3}}),true);assert.equal(s.complete,false);
  advance(s,37);assert.equal(s.stats.sold.egg,3);assert.equal(s.complete,true);
  assert.equal(s.events.find(e=>e.kind==='win').stars,3);
  const before=s.coins;assert.equal(action(s,'buy',{kind:'chicken'}),false);assert.equal(s.coins,before);
});
test('sandbox never auto-finishes, pause and resume freeze/unfreeze time, snapshot deep-copies',()=>{
  const s=make();advance(s,1);assert.equal(s.complete,false);
  assert.equal(action(s,'pause'),true);const t=s.time;advance(s,5);assert.equal(s.time,t);
  assert.equal(action(s,'plant',{x:.2,y:.2}),false);assert.equal(action(s,'pause'),true);
  advance(s,1);assert.ok(s.time>t);
  const cp=F.snapshot(s);cp.animals[0].hunger=-1;assert.ok(s.animals[0].hunger>0);
});


// Gameplay smoke test: an automated player interacts ONLY through dispatch.
// No balances/stock/goal stats are manually injected after starting levels.
test('all eighteen campaign levels are achievable through normal gameplay',()=>{
  const random=()=>.21;
  const chain=item=>{const hit=Object.entries(F.factories).find(([k,f])=>f.output===item);return hit?[...Object.keys(F.factoryInputs(hit[0])).flatMap(chain),hit[0]]:[]};
  for(let lv=0;lv<F.sandboxIndex;lv++){
    const s=F.newGame(lv,random),L=F.levels[lv];
    const needs=[...new Set(L.goals.flatMap(g=>chain(g[1])))];
    const inputs=new Set(needs.flatMap(k=>Object.keys(F.factoryInputs(k))));
    const goals=new Set(L.goals.filter(g=>g[0]==='sold').map(g=>g[1]));
    const d=(type,o={})=>{if(type==="build"||type==="process")F.switchArea(s,F.zoneForFactory(o.kind));if(type==="collect"){const drop=s.drops.find(x=>x.id===o.id);if(drop)F.switchArea(s,F.zoneOf(drop));}return F.dispatch(s,{type,...o},random)};
    for(let i=0;i<18000&&!s.complete;i++){
      for(const a of s.animals){
        F.switchArea(s,F.zoneOf(a));if(a.hunger<72&&!s.grass.some(g=>F.zoneOf(g)===F.zoneOf(a)&&Math.hypot(g.x-a.x,g.y-a.y)<.055)){
          if(!s.water&&s.coins>=F.cfg.wellCost)d('refill');if(s.water)d('plant',{x:a.x,y:a.y});
        }
      }
      for(const w of [...s.wolves])if(s.coins>=100){F.switchArea(s,F.zoneOf(w));d('capture',{cage:'wood',x:w.x,y:w.y});}
      if(lv>=5&&s.coins>F.upgradeCost(s,'warehouseLevel')+1000&&s.warehouseLevel<6&&F.stockWeight(s)>F.capacity(s)*.65)d('upgrade',{kind:'warehouseLevel'});
      if(lv>=5&&s.coins>F.upgradeCost(s,'truckLevel')+1600&&s.truck.phase==='idle'&&s.truckLevel<6&&F.stockWeight(s)>=F.truckCapacity(s))d('upgrade',{kind:'truckLevel'});
      for(const k of needs)if(!s.factory[k].level&&s.coins>=F.factories[k].cost+(lv>=5?100:40))d('build',{kind:k});
      for(const k of needs)if(s.factory[k].level&&s.factory[k].left===0){
        const f=F.factories[k],cg=L.goals.find(g=>g[1]===f.output&&g[0]==='collect'),sg=L.goals.find(g=>g[1]===f.output&&g[0]==='sold');
        if(sg&&F.progress(s,sg)>=sg[2]&&!inputs.has(f.output)&&(!cg||F.progress(s,cg)>=cg[2]))continue;
        if(inputs.has(f.output)||cg&&F.progress(s,cg)<cg[2]||sg&&F.progress(s,sg)<sg[2])d('process',{kind:k});
      }
      if(F.areaUnlocked(s)){F.switchArea(s,'garden');for(const [k,r] of Object.entries(F.stationRules))for(let j=0;j<s.stations[k].length;j++)if(s.stations[k][j]===r.capacity)d('stationHarvest',{kind:k,index:j});}
      const drops=[...s.drops];if(lv>=5)drops.sort((a,b)=>F.items[b.kind].price/F.items[b.kind].weight-F.items[a.kind].price/F.items[a.kind].weight);
      for(const drop of drops)d('collect',{id:drop.id});
      if(s.truck.phase==='idle'){
        let cap=F.truckCapacity(s),cargo={};
        for(const [k,v] of Object.entries(s.stock).sort(([a],[b])=>Number(goals.has(b))-Number(goals.has(a))||F.items[b].price/F.items[b].weight-F.items[a].price/F.items[a].weight)){
          const keep=inputs.has(k)?(lv>=5?(s.coins<150?0:3):(s.coins<100?1:4)):0;
          const qty=Math.min(Math.max(0,v-keep),Math.floor(cap/F.items[k].weight));
          if(qty){cargo[k]=qty;cap-=qty*F.items[k].weight;}
        }
        if(Object.keys(cargo).length)d('ship',{cargo});
      }
      F.update(s,.5,random);
    }
    console.log('campaign '+(lv+1)+': '+Math.round(s.time)+' s');if(!s.complete)console.log(JSON.stringify({coins:s.coins,animals:s.animals.map(a=>[a.kind,a.hunger]),stock:s.stock,factory:s.factory,stats:s.stats}));assert.equal(s.complete,true,'level '+(lv+1)+' ('+L.name+') failed: '+JSON.stringify(L.goals.map(g=>[g,F.progress(s,g)])));
    assert.ok(s.coins>=0,'negative money');
    assert.ok(F.stockWeight(s)<=F.capacity(s),'warehouse exceeded capacity');
    assert.ok(s.animals.length>0,'all animals lost');
  }
});

test('expanded upgrade trees remain monotonic, affordable only when paid and have correct limits',()=>{
 const s=make();s.coins=100000000;s.animals=[];
 const caps={wellLevel:20,warehouseLevel:1168,truckLevel:100};
 for(const [k,rule] of Object.entries(F.upgradeRules)){
   let prev=0;
   while(s[k]<rule.max){const cost=F.upgradeCost(s,k),before=s.coins;assert.ok(cost>prev);assert.equal(action(s,'upgrade',{kind:k}),true);assert.equal(s.coins,before-cost);prev=cost}
   assert.equal(action(s,'upgrade',{kind:k}),false);
 }
 assert.equal(F.wellCapacity(s),caps.wellLevel);assert.equal(F.capacity(s),caps.warehouseLevel);assert.equal(F.truckCapacity(s),caps.truckLevel);assert.ok(F.tripSeconds(s)>10&&F.tripSeconds(s)<36);
 for(const kind of Object.keys(F.factories)){
  let prev=0;for(let i=0;i<F.cfg.factoryMax;i++){const cost=F.factoryCost(s,kind),before=s.coins;assert.ok(cost>prev);assert.equal(action(s,'build',{kind}),true);assert.equal(s.coins,before-cost);prev=cost}
  assert.equal(s.factory[kind].level,8);assert.ok(F.factorySeconds(s,kind)>F.factories[kind].seconds*.5);assert.equal(action(s,'build',{kind}),false);
 }
});
test('V2 save conversion preserves balance, unlocked progression and stock, scales the former well capacity once',()=>{
 const s=make();delete s.balanceRevision;s.water=5;s.wellLevel=2;s.stock={egg:9,milk:2};s.coins=3456;s.stats.captured=7;
 F.migrate(s);assert.equal(s.water,4);assert.equal(s.coins,3456);assert.deepEqual(s.stock,{egg:9,milk:2});assert.equal(s.stats.captured,7);assert.equal(s.balanceRevision,7);F.migrate(s);assert.equal(s.water,4);
});
test('wood failure emits breaking event, no duplicates, and same wolf sells only on actual market arrival',()=>{
 const s=make();s.animals=[];s.coins=1000;addWolf(s,.5,.5);
 assert.equal(F.dispatch(s,{type:'capture',cage:'wood',x:.5,y:.5},()=>.99),true);assert.equal(s.events.at(-1).kind,"trap-hold");assert.equal(s.coins,900);assert.equal(s.drops.length,0);assert.equal(s.stats.captured,0);F.update(s,.5,()=>.5);assert.equal(s.events.at(-1).kind,"cage-break");assert.equal(s.events.at(-1).broken,true);
 assert.equal(F.dispatch(s,{type:'capture',cage:'wood',x:.5,y:.5},()=>0),true);assert.equal(s.events.at(-1).broken,false);assert.equal(s.coins,800);assert.equal(s.drops.length,1);
 assert.equal(action(s,'collect',{id:s.drops[0].id}),true);assert.equal(s.stock.wolf,1);assert.equal(action(s,'ship',{cargo:{wolf:1}}),true);advance(s,35);assert.equal(s.coins,800);advance(s,1.2);assert.equal(s.coins,1350);assert.equal(s.stats.sold.wolf,1);
});
test('first successful sale is attainable within a minute on new game, while 10 minute sandbox cannot max every facility',()=>{
 const s=F.newGame(0,()=>.4);let first=null;
 for(let i=0;i<70&&!first;i++){for(const d of [...s.drops])action(s,'collect',{id:d.id});if(s.truck.phase==='idle'&&s.stock.egg)action(s,'ship',{cargo:{egg:s.stock.egg}});advance(s,1);if(s.stats.earned)first=s.time}
 assert.ok(first>=55&&first<=60,'first sale '+first);
 const farm=make();const d=(type,o={})=>{if(type==='build'||type==='process')F.switchArea(farm,F.zoneForFactory(o.kind));return F.dispatch(farm,{type,...o},()=>.2)};
 let firstIncome=null;
 for(let i=0;i<600;i++){
  for(const a of farm.animals){F.switchArea(farm,F.zoneOf(a));if(a.hunger<72&&!farm.grass.some(g=>Math.hypot(a.x-g.x,a.y-g.y)<.05)){if(!farm.water&&farm.coins>=F.cfg.wellCost)d('refill');if(farm.water)d('plant',{x:a.x,y:a.y})}}
  for(const w of [...farm.wolves]){F.switchArea(farm,F.zoneOf(w));d('capture',{cage:'wood',x:w.x,y:w.y});}
  for(const drop of [...farm.drops]){F.switchArea(farm,F.zoneOf(drop));d('collect',{id:drop.id});}
  for(const k of Object.keys(F.factories))if(F.factoryCost(farm,k)+250<=farm.coins&&farm.factory[k].level<3)d('build',{kind:k});
  for(const [k,f] of Object.entries(F.factories))if(farm.factory[k].level&&F.factoryReadyBatch(farm,k)>0)d('process',{kind:k});
  if(farm.truck.phase==='idle'){let cap=F.truckCapacity(farm),cargo={};for(const [k,v] of Object.entries(farm.stock).sort(([a],[b])=>F.items[b].price/F.items[b].weight-F.items[a].price/F.items[a].weight)){const qty=Math.min(v,Math.floor(cap/F.items[k].weight));if(qty){cargo[k]=qty;cap-=qty*F.items[k].weight}}if(Object.keys(cargo).length)d('ship',{cargo})}
  if(F.stockWeight(farm)>F.capacity(farm)*.8&&farm.coins>F.upgradeCost(farm,'warehouseLevel')+300)d('upgrade',{kind:'warehouseLevel'});
  F.update(farm,1,()=>.2);if(firstIncome===null&&farm.stats.earned)firstIncome=farm.time;
 }
 assert.ok(firstIncome!==null&&firstIncome<90);assert.ok(farm.animals.length>0);assert.ok(farm.stats.earned>0);assert.ok(Object.values(farm.factory).some(b=>b.level<4));assert.ok(farm.warehouseLevel<F.upgradeRules.warehouseLevel.max);console.log('sandbox 600s:',JSON.stringify({firstIncome,coins:farm.coins,earned:farm.stats.earned,warehouseLevel:farm.warehouseLevel,factoryLevels:Object.fromEntries(Object.entries(farm.factory).map(([k,v])=>[k,v.level]))}));
});


test('each chicken independently selects a fresh 17–23 second interval after each egg; all animal species have variable intervals',()=>{
 const vals=[.01,.99];let cursor=0; const rand=()=>vals[cursor++%2];
 const a=F.newGame(0,()=>.01),b=F.newGame(0,()=>.99);
 assert.ok(a.animals.every(c=>c.nextProduce>=17&&c.nextProduce<17.1));
 assert.ok(b.animals.every(c=>c.nextProduce>22.9&&c.nextProduce<=23));
 const s=F.newGame(0,()=>.5); s.animals[0].nextProduce=17;s.animals[1].nextProduce=23;
 F.update(s,16.8,()=>.99);assert.equal(s.drops.length,0);
 F.update(s,.4,()=>.99);assert.equal(s.drops.length,1);assert.ok(s.animals[0].nextProduce>22.9);
 assert.equal(s.animals[1].nextProduce,23);
 F.update(s,6,()=>.01);assert.equal(s.drops.length,2);assert.ok(s.animals[1].nextProduce<17.1);
 const legacy=make();legacy.coins=1000;assert.ok(action(legacy,"buy",{kind:"sheep"}));delete legacy.animals[0].nextProduce;F.update(legacy,.2,()=>.01);assert.ok(legacy.animals[0].nextProduce>=17&&legacy.animals[0].nextProduce<=23);
 assert.equal(legacy.animals.find(v=>v.kind==='sheep').nextProduce,35);for(const k of Object.keys(F.animals)){const base=F.animals[k].interval;assert.ok(Math.abs(F.productionInterval(legacy,k,()=>0)-base*.85)<1e-9);assert.ok(Math.abs(F.productionInterval(legacy,k,()=>1)-base*1.15)<1e-9)}
});

test('18 campaign levels have valid unlock gates, item chains and progression',()=>{
 assert.equal(F.sandboxIndex,18);
 for(let i=0;i<F.sandboxIndex;i++){
  const s=F.newGame(i,rng),L=F.levels[i];
  for(const kind of Object.keys(L.animals))assert.ok(F.available(s,"animal",kind));
  for(const [_,product] of L.goals){assert.ok(F.items[product]);const f=Object.entries(F.factories).find(([_,v])=>v.output===product);if(f) assert.ok(F.available(s,"factory",f[0]),"locked goal "+product+" in "+i)}
 }
 const s=F.newGame(0,rng);s.coins=100000;assert.equal(action(s,"buy",{kind:"silkworm"}),false);assert.equal(action(s,"build",{kind:"apiary"}),false);assert.equal(s.coins,100000);
 const p=F.normalizeProfile({unlocked:6});assert.equal(F.available(F.newGame(F.sandboxIndex,rng,p),"animal","silkworm"),true);assert.equal(F.available(F.newGame(F.sandboxIndex,rng,p),"animal","bee"),false);
});
test('first clear gives increased credits, repeat grants half',()=>{
 const p=F.normalizeProfile();assert.equal(F.clearReward(p,0,1),10);assert.equal(p.unlocked,1);assert.equal(F.clearReward(p,0,1),5);assert.equal(F.clearReward(p,0,3),7);assert.equal(p.credits,22);assert.equal(F.clearReward(p,3,3),0);assert.equal(F.clearReward(p,1,3),14);
});
test('animal speed and twin bonuses and factory research have strict caps and costs',()=>{
 const p=F.normalizeProfile({credits:1000,unlocked:17});
 for(let i=0;i<5;i++){assert.equal(F.purchaseResearch(p,"speed","chicken"),true);assert.equal(F.purchaseResearch(p,"double","chicken"),true)}
 assert.equal(F.purchaseResearch(p,"speed","chicken"),false);assert.equal(F.purchaseResearch(p,"double","chicken"),false);
 for(let i=0;i<3;i++)assert.equal(F.purchaseResearch(p,"factory","mill"),true);assert.equal(F.purchaseResearch(p,"factory","mill"),false);
 const s=F.newGame(0,()=>.5,p);assert.ok(s.animals.every(a=>a.nextProduce===17));s.animals=s.animals.slice(0,1);s.animals[0].nextProduce=.1;
 F.update(s,.2,()=>0);assert.equal(s.drops.length,2);assert.ok(s.events.some(e=>e.kind==="bonus"));
 const q=F.newGame(1,rng,p);q.factory.mill.level=1;assert.equal(F.factorySeconds(q,"mill"),18*.91);
 const copy=F.normalizeProfile(JSON.parse(JSON.stringify(p)));assert.deepEqual(copy,p);
});
test('V3 sandbox save migrates to V4 sandbox without losing money or inventory',()=>{
 const s=make();s.level=6;s.balanceRevision=4;s.coins=2345;s.stock={egg:7};delete s.factory.silkhouse;delete s.factory.apiary;delete s.profile;F.migrate(s);
 assert.equal(s.level,F.sandboxIndex);assert.equal(s.coins,2345);assert.deepEqual(s.stock,{egg:7});assert.equal(s.profile.unlocked,5);assert.equal(s.factory.silkhouse.level,0);
});

test("two area fields remain independent, with shared finances and ongoing offscreen simulation",()=>{
 const s=F.newGame(F.sandboxIndex,rng,{unlocked:17});s.coins=10000;
 assert.equal(action(s,"plant",{x:.5,y:.5}),true);assert.equal(s.water,5);
 assert.equal(F.switchArea(s,"garden"),true);assert.equal(s.water,6);assert.equal(action(s,"plant",{x:.5,y:.5}),true);assert.equal(s.grass.length,2);
 assert.equal(action(s,"buy",{kind:"bee"}),true);assert.equal(action(s,"buy",{kind:"silkworm"}),true);
 const garden=s.animals.filter(a=>a.zone==="garden");const farm=s.animals.filter(a=>a.zone==="farm");assert.ok(garden.length===2&&farm.length>0);
 assert.equal(F.switchArea(s,"farm"),true);assert.equal(s.water,5);
 F.update(s,60,rng);assert.ok(s.stations.bee[0]>0);assert.ok(!s.drops.some(d=>d.kind==="honey"));
 assert.equal(F.dispatch(s,{type:"stationHarvest",kind:"bee",index:0}),false);F.switchArea(s,"garden");assert.equal(F.dispatch(s,{type:"stationHarvest",kind:"bee",index:0}),false);
 F.switchArea(s,"farm");F.spawnWolf(s,rng,"farm");F.spawnWolf(s,rng,"garden");const w=s.wolves.find(w=>w.kind==="wolf"),h=s.wolves.find(w=>w.kind==="hornet");
 assert.equal(F.dispatch(s,{type:"capture",cage:"iron",x:w.x,y:w.y},()=>.99),true);assert.ok(s.wolves.some(w=>w.id===h.id));assert.equal(s.stats.capturedByKind.wolf,1);assert.equal(s.stats.capturedByKind.hornet,0);
 F.switchArea(s,"garden");assert.equal(F.dispatch(s,{type:"capture",cage:"iron",x:h.x,y:h.y},()=>.99),true);assert.equal(s.stats.capturedByKind.hornet,1);
 const locked=F.newGame(0,rng);assert.equal(F.switchArea(locked,"garden"),false);
});

test("bees and silkworms carry to fixed stations; full stores block deliveries until manual harvest",()=>{
 const s=F.newGame(15,()=>.5,{unlocked:17});s.animals=[];s.coins=99999;F.switchArea(s,"garden");
 for(let i=0;i<4;i++)assert.ok(F.dispatch(s,{type:"buy",kind:"bee"},()=>.5));
 for(const a of s.animals){a.hunger=100;a.nextProduce=.1;a.x=.91;a.y=.86;}
 F.update(s,.2,()=>.5);assert.ok(s.animals.every(a=>a.carrying===1));assert.equal(s.stations.bee[0],0);
 assert.equal(F.dispatch(s,{type:"stationHarvest",kind:"bee",index:0}),false);
 F.update(s,.2,()=>.5);assert.equal(s.stations.bee[0],4);assert.ok(s.animals.every(a=>!a.carrying));assert.equal(s.stock.honey,undefined);
 s.animals[0].nextProduce=.1;F.update(s,.4,()=>.5);assert.equal(s.animals[0].carrying,1);assert.equal(s.stations.bee[0],4);
 assert.equal(F.dispatch(s,{type:"stationHarvest",kind:"bee",index:0}),true);assert.equal(s.stock.honey,2);assert.equal(s.stats.collected.honey,2);assert.equal(s.stations.bee[0],0);
 F.update(s,.2,()=>.5);assert.equal(s.stations.bee[0],1);assert.equal(s.animals[0].carrying,0);
 for(let i=1;i<6;i++){const cost=F.stationCost(s,"bee"),coins=s.coins;assert.equal(F.dispatch(s,{type:"stationBuy",kind:"bee"}),true);assert.equal(s.coins,coins-cost)}
 assert.equal(s.stations.bee.length,6);assert.equal(F.dispatch(s,{type:"stationBuy",kind:"bee"}),false);
 s.stations.silkworm[0]=3;s.stock={egg:F.capacity(s)};assert.equal(F.dispatch(s,{type:"stationHarvest",kind:"silkworm",index:0}),false);assert.equal(s.stations.silkworm[0],3);s.stock={};assert.ok(F.dispatch(s,{type:"stationHarvest",kind:"silkworm",index:0}));assert.equal(s.stock.cocoon,3);
});

test("endless 12 minute day has 6 minute day, 6 minute night, clock starts 06:00",()=>{
 const s=make();s.animals=[];s.nextWolf=null;s.nextHornet=null;
 assert.deepEqual(F.clockInfo(s),{day:1,night:false,hour:6,minute:0,phase:0});
 advance(s,360.1);assert.ok(F.isNight(s));assert.equal(F.clockInfo(s).hour,18);
 advance(s,360);assert.equal(F.clockInfo(s).day,2);assert.equal(F.isNight(s),false);assert.equal(F.clockInfo(s).hour,6);
 const c=F.newGame(0,rng);c.dayClock=400;assert.equal(F.isNight(c),false);assert.equal(F.beginNightSkip(c),null);
});
test("night animal movement is 90% and production intervals grow 10%, factories remain normal",()=>{
 const day=make(),night=make();night.dayClock=360;
 for(const s of [day,night]){s.nextWolf=s.nextHornet=null;s.animals=s.animals.slice(0,1);const a=s.animals[0];a.x=.2;a.y=.2;a.target={x:.9,y:.2};a.hunger=100;a.produce=0;a.nextProduce=20}
 F.update(day,1,rng);F.update(night,1,rng);
 assert.ok(Math.abs((night.animals[0].x-.2)/(day.animals[0].x-.2)-.9)<1e-8);
 advance(day,19.1);advance(night,19.1);assert.equal(day.drops.length,1);assert.equal(night.drops.length,0);
 advance(night,2.1);assert.equal(night.drops.length,1);
});
test("skip full night takes exactly 3 real seconds, performs 48 work seconds, truck and factories work",()=>{
 const s=make();s.dayClock=360;s.nextWolf=s.nextHornet=null;s.coins=2000;s.stock={egg:3};s.animals=[];
 assert.ok(action(s,"build",{kind:"mill"}));assert.ok(action(s,"process",{kind:"mill"}));assert.ok(action(s,"ship",{cargo:{egg:2}}));
 const p=F.beginNightSkip(s);assert.equal(p.workTotal,48);assert.equal(p.duration,3);
 let r=F.advanceNightSkip(s,p,1,rng);assert.equal(r.done,false);assert.ok(Math.abs(s.time-16)<1e-6);
 r=F.advanceNightSkip(s,p,1.99,rng);assert.equal(r.done,false);assert.ok(F.isNight(s));
 r=F.advanceNightSkip(s,p,.01,rng);assert.equal(r.done,true);assert.equal(r.interrupted,false);assert.ok(Math.abs(s.time-48)<1e-6);assert.equal(s.dayClock,720);assert.equal(s.truck.phase,"back");assert.ok(Math.abs(s.truck.left-24)<.21);assert.ok(s.drops.some(d=>d.kind==="flour"));assert.equal(F.clockInfo(s).hour,6);
});
test("an invasion interrupts the skip exactly at spawn, no future loot, re-sleep always takes 3 seconds",()=>{
 const s=make();s.dayClock=360;s.nextWolf=24;s.nextHornet=null;s.animals=s.animals.slice(0,1);s.animals[0].nextProduce=20;s.animals[0].hunger=100;s.coins=2000;
 const p=F.beginNightSkip(s),r=F.advanceNightSkip(s,p,3,rng);assert.equal(r.interrupted,true);assert.equal(r.zone,"farm");assert.ok(Math.abs(s.time-24)<1e-7);assert.ok(F.isNight(s));assert.equal(s.drops.filter(d=>d.kind==="egg").length,1);assert.equal(s.wolves.length,1);const w=s.wolves[0];assert.ok(w.age<=.21);
 F.switchArea(s,"farm");assert.ok(F.dispatch(s,{type:"capture",cage:"iron",x:w.x,y:w.y},rng));const p2=F.beginNightSkip(s);assert.equal(p2.duration,3);assert.ok(p2.workTotal<=24.01);assert.equal(F.advanceNightSkip(s,p2,2.99,rng).done,false);assert.equal(F.advanceNightSkip(s,p2,.01,rng).done,true);assert.equal(s.dayClock,720);assert.equal(F.isNight(s),false);
});
test("partial nighttime skip keeps real time three seconds, existing threat interrupts without simulating",()=>{
 const s=make();s.dayClock=540;s.nextWolf=s.nextHornet=null;
 const p=F.beginNightSkip(s);assert.equal(p.duration,3);assert.equal(p.workTotal,24);F.spawnWolf(s,rng,"garden");const r=F.advanceNightSkip(s,p,1,rng);assert.equal(r.interrupted,true);assert.equal(r.zone,"garden");assert.equal(s.time,0);assert.equal(s.dayClock,540);
});
