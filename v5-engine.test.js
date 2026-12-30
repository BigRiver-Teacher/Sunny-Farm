/* V5 endless business deterministic regressions. Run: node --test v5-engine.test.js */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('./dist/engine.js');
const rng=()=>.5;
const make=(unlocked=17)=>{let s=F.newGame(F.sandboxIndex,rng,{unlocked});s.nextWolf=s.nextHornet=null;return s};
const act=(s,type,opts={},r=rng)=>F.dispatch(s,{type,...opts},r);
const tick=(s,t,r=rng)=>{while(t>1e-8){let d=Math.min(t,30);F.update(s,d,r);t-=d}};
const makeOrder=(s,id,item,qty,price,deadline)=>({id,item,qty,price,deadline,status:'available',finishedAt:null});
const addDrop=(s,kind,zone)=>{let d={id:s.nextId++,kind,x:.5,y:.5,zone,age:0};s.drops.push(d);return d};
const setWeather=(s,kind)=>s.business.weather={kind,until:s.time+999,nextRain:s.time+15};
test('V5 business only affects endless mode: campaign remains static and rejects new operations',()=>{
 const s=F.newGame(5,rng,{unlocked:17});s.coins=99999;let info=F.businessInfo(s);
 assert.equal(info.enabled,false);assert.equal(info.weather.kind,'sun');assert.equal(info.weather.waterCost,1);
 for(const [type,o] of [['landExpand',{zone:'farm'}],['automationBuy',{zone:'farm',kind:'dog'}],['orderAccept',{id:1}]])assert.equal(act(s,type,o),false);
 assert.equal(F.marketPrice(s,'egg'),F.items.egg.price);s.animals=[];s.nextWolf=s.nextHornet=null;tick(s,600,()=>.99);assert.equal(F.businessInfo(s).orders.length,0);assert.equal(F.businessInfo(s).weather.kind,'sun');
});
test('weather transitions randomly, rain preserves and creates feed in both unlocked zones without water charges',()=>{
 const s=make();s.coins=9999;F.switchArea(s,'garden');assert.ok(act(s,'buy',{kind:'bee'}));F.switchArea(s,'farm');
 s.animals=s.animals.filter(a=>a.kind==='chicken').slice(0,1).concat(s.animals.filter(a=>a.kind==='bee'));
 for(const a of s.animals){a.x=.2;a.y=.2;a.hunger=55;a.target={x:.2,y:.2}}
 s.grass=[{id:s.nextId++,zone:'farm',x:.8,y:.8,health:1,age:30},{id:s.nextId++,zone:'garden',x:.8,y:.8,health:1,age:30}];
 s.business.weather.until=.1;F.update(s,.2,()=>.65);assert.equal(F.weatherInfo(s).kind,'rain');assert.equal(F.weatherInfo(s).waterCost,1);
 assert.ok(s.grass.every(g=>g.health>1&&g.age<30.2));s.business.weather.nextRain=s.time+.01;let coins=s.coins,water=s.water;
 F.update(s,.2,()=>.65);assert.equal(s.coins,coins);assert.equal(s.water,water);assert.ok(s.grass.some(g=>g.zone==='farm'&&g.x<.3));assert.ok(s.grass.some(g=>g.zone==='garden'&&g.x<.3));
 s.business.weather.until=s.time+.01;F.update(s,.2,()=>.95);assert.equal(F.weatherInfo(s).kind,'drought');
 s.business.weather.until=s.time+.01;F.update(s,.2,()=>.10);assert.equal(F.weatherInfo(s).kind,'sun');
});
test('drought costs exactly two water uses per patch in both zones, without changing refill price',()=>{
 const s=make();setWeather(s,'drought');assert.equal(F.weatherInfo(s).waterCost,2);let c=s.coins;
 assert.equal(act(s,'plant',{x:.2,y:.2}),true);assert.equal(s.water,4);assert.equal(act(s,'plant',{x:.45,y:.45}),true);assert.equal(s.water,2);
 assert.equal(act(s,'plant',{x:.7,y:.7}),true);assert.equal(s.water,0);assert.equal(act(s,'plant',{x:.3,y:.8}),false);
 assert.ok(act(s,'refill'));assert.equal(s.water,6);assert.equal(s.coins,c-F.cfg.wellCost);
 F.switchArea(s,'garden');assert.ok(act(s,'plant',{x:.2,y:.2}));assert.equal(s.water,4);F.switchArea(s,'farm');assert.equal(s.water,6);
 s.water=1;assert.equal(act(s,'plant',{x:.9,y:.3}),false);assert.equal(s.water,1);
});
test('dynamic market changes only after delivery, is shared and recovers toward base, dispatched quote locks',()=>{
 const s=make();s.animals=[];s.stock={egg:12,milk:1};let c=s.coins,base=F.items.egg.price;
 assert.equal(F.marketPrice(s,'egg'),base);assert.equal(F.cargoQuote(s,{egg:12}).value,12*base);assert.ok(act(s,'ship',{cargo:{egg:12}}));
 tick(s,35.5);assert.equal(F.marketPrice(s,'egg'),base);assert.equal(s.coins,c);tick(s,1);assert.equal(s.coins,c+12*base);
 let depressed=F.marketPrice(s,'egg');assert.ok(depressed<base&&depressed>=base*.75);F.switchArea(s,'garden');assert.equal(F.marketPrice(s,'egg'),depressed);assert.equal(F.marketPrice(s,'milk'),F.items.milk.price);
 tick(s,36);s.stock.egg=8;let quote=F.cargoQuote(s,{egg:8});assert.ok(act(s,'ship',{cargo:{egg:8}}));assert.equal(s.truck.value,quote.value);
 c=s.coins;tick(s,36.5);assert.equal(s.coins,c+quote.value);assert.ok(F.marketPrice(s,'egg')>=Math.round(base*.75));
 tick(s,450);assert.equal(F.marketPrice(s,'egg'),base);F.switchArea(s,'farm');assert.equal(F.marketPrice(s,'egg'),base);
});
test('orders appear randomly with achievable quantity; offer accepts string ID and has a strict deadline',()=>{
 const s=make();tick(s,25.3,()=>.3);let info=F.businessInfo(s);assert.equal(info.orders.length,1);const o=info.orders[0];
 assert.equal(o.status,'available');assert.ok(o.qty*F.items[o.item].weight<=F.truckCapacity(s));assert.ok(o.price>F.items[o.item].price);assert.ok(o.bonus>0);assert.ok(o.remaining>F.tripSeconds(s));assert.equal(o.key,o.item);
 assert.ok(act(s,'orderAccept',{id:String(o.id)}));assert.equal(act(s,'orderAccept',{id:o.id}),false);
 const internal=s.business.orders.find(x=>x.id===o.id);internal.deadline=s.time+1;tick(s,1.5);assert.equal(internal.status,'expired');assert.equal(act(s,'orderAccept',{id:o.id}),false);
});
test('order payout requires a full eligible shipment, matches once, credits only on arrival',()=>{
 const s=make();s.animals=[];s.stock={egg:7};s.business.nextOrder=99999;
 s.business.orders=[makeOrder(s,1,'egg',3,70,120),makeOrder(s,2,'egg',3,65,150)];
 assert.ok(act(s,'orderAccept',{id:'1'}));assert.ok(act(s,'orderAccept',{id:'2'}));
 assert.equal(F.cargoQuote(s,{egg:2}).orderBonus,0);const q=F.cargoQuote(s,{egg:4});
 assert.deepEqual(q.matchedOrderIds,[1]);assert.equal(q.orderBonus,(70-45)*3);assert.equal(q.value,255);let coins=s.coins;
 assert.ok(act(s,'ship',{cargo:{egg:4}}));assert.equal(s.business.orders[0].status,'inTransit');assert.equal(s.business.orders[1].status,'accepted');assert.equal(s.coins,coins);
 tick(s,35);assert.equal(s.coins,coins);tick(s,1.5);assert.equal(s.coins,coins+255);assert.equal(s.business.orders[0].status,'completed');
 assert.equal(s.stats.sold.egg,4);tick(s,37);let quote=F.cargoQuote(s,{egg:3});assert.deepEqual(quote.matchedOrderIds,[2]);assert.ok(quote.orderBonus>0);
 assert.ok(act(s,'ship',{cargo:{egg:3}}));let c=s.coins;tick(s,37);assert.equal(s.coins,c+quote.value);assert.equal(s.business.orders.find(o=>o.id===2).status,'completed');
});
test('orders whose delivery is too late do not reserve bonus or change normal market sale',()=>{
 const s=make();s.animals=[];s.stock={egg:4};s.business.orders=[makeOrder(s,1,'egg',4,75,30)];assert.equal(act(s,'orderAccept',{id:1}),false);
 s.business.orders[0].status='accepted';let q=F.cargoQuote(s,{egg:4});assert.equal(q.orderBonus,0);assert.deepEqual(q.matchedOrderIds,[]);
 assert.ok(act(s,'ship',{cargo:{egg:4}}));let c=s.coins;tick(s,37);assert.equal(s.coins,c+4*F.items.egg.price);assert.equal(s.business.orders[0].status,'expired');
});
test('V4 save gains business data without resetting existing balance, timers, research, or cargo',()=>{
 const s=make();s.coins=9876;s.stock={egg:4,milk:2};s.time=480;s.dayClock=480;let interval=s.animals[0].nextProduce;
 delete s.business;F.migrate(s);assert.equal(s.coins,9876);assert.deepEqual(s.stock,{egg:4,milk:2});assert.equal(s.dayClock,480);assert.equal(s.animals[0].nextProduce,interval);assert.equal(s.business.weather.kind,'sun');assert.equal(s.business.weather.until,660);assert.ok(F.businessInfo(s).enabled);
 s.business.orders=[makeOrder(s,1,'egg',4,70,600)];assert.ok(act(s,'orderAccept',{id:1}));assert.ok(act(s,'ship',{cargo:{egg:4}}));
 const saved=F.snapshot(s),restored=F.migrate(saved);assert.equal(restored.business.orders[0].status,'inTransit');assert.equal(restored.truck.value,s.truck.value);let c=restored.coins;tick(restored,37);assert.equal(restored.coins,c+s.truck.value);assert.equal(restored.business.orders[0].status,'completed');
});
test('paid collectors work independently offscreen, harvest full stations, stop when disabled or storage full',()=>{
 const s=make();s.coins=20000;let buyCost=F.automationRules.collector.cost;assert.ok(act(s,'automationBuy',{zone:'farm',kind:'collector'}));assert.equal(s.coins,20000-buyCost);assert.equal(act(s,'automationBuy',{zone:'farm',kind:'collector'}),false);
 assert.ok(act(s,'automationBuy',{zone:'garden',kind:'collector'}));F.switchArea(s,'garden');s.animals=[];let c=s.coins;addDrop(s,'egg','farm');s.stations.bee[0]=4;
 s.business.automation.farm.collector.nextAt=s.time+.01;s.business.automation.garden.collector.nextAt=s.time+.01;
 tick(s,.2);assert.equal(s.stock.egg,1);assert.equal(s.stock.honey,2);assert.equal(s.stations.bee[0],0);assert.equal(s.coins,c-6);assert.equal(s.area,'garden');
 assert.ok(act(s,'automationToggle',{kind:'collector',zone:'farm'}));const d=addDrop(s,'egg','farm');tick(s,7);assert.ok(s.drops.some(x=>x.id===d.id));
 s.stock={egg:F.capacity(s)};s.stations.bee[0]=4;c=s.coins;tick(s,7);assert.equal(s.coins,c);assert.equal(s.stations.bee[0],4);
 assert.ok(act(s,'automationToggle',{zone:'farm',kind:'collector'}));s.stock={};s.coins=0;s.business.automation.farm.collector.nextAt=s.time+.01;tick(s,.2);assert.equal(s.business.automation.farm.collector.enabled,false);assert.equal(s.coins,0);
});
test('paid irrigation consumes per-zone water and coin cost; refills only when needed and can pause',()=>{
 const s=make();s.coins=20000;assert.ok(act(s,'automationBuy',{zone:'farm',kind:'irrigation'}));let a=s.animals[0];s.animals=[a];a.hunger=50;a.x=.5;a.y=.5;a.target={x:.5,y:.5};s.water=0;s.waterByArea.farm=0;
 F.switchArea(s,'garden');setWeather(s,'drought');let c=s.coins,w=s.water;s.business.automation.farm.irrigation.nextAt=s.time+.01;
 tick(s,.2);assert.equal(s.coins,c-F.cfg.wellCost-F.automationRules.irrigation.upkeep);assert.equal(s.water,w);assert.equal(s.waterByArea.farm,4);assert.equal(s.grass.length,1);assert.equal(s.grass[0].zone,'farm');
 assert.ok(act(s,'automationToggle',{zone:'farm',kind:'irrigation'}));s.grass=[];tick(s,12);assert.equal(s.grass.length,0);
});
test('guard reduces attack threat but cannot capture, cannot protect other zone and has upkeep',()=>{
 const s=make();s.coins=10000;assert.ok(act(s,'automationBuy',{zone:'farm',kind:'dog'}));let a=s.animals[0];s.animals=[a];a.x=a.y=.5;a.target={x:.5,y:.5};a.hunger=100;
 const w={id:s.nextId++,kind:'wolf',zone:'farm',x:.5,y:.5,age:5,bite:3};s.wolves=[w];
 tick(s,.2);assert.equal(s.animals.length,1);assert.equal(s.wolves.length,1);assert.equal(s.stats.captured,0);assert.equal(s.drops.length,0);
 tick(s,4.8);assert.equal(s.animals.length,0);assert.equal(s.wolves.length,0);assert.equal(s.stats.lost,1);assert.equal(s.stats.captured,0);
 let c=s.coins;s.business.automation.farm.dog.nextAt=s.time+.01;tick(s,.2);assert.equal(s.coins,c-F.automationRules.dog.upkeep);
 s.coins=0;s.business.automation.farm.dog.nextAt=s.time+.01;tick(s,.2);assert.equal(s.business.automation.farm.dog.enabled,false);
});
test('land expansion strictly extends farm and garden separately, raises actual animal and factory batch capacity',()=>{
 const s=make();s.coins=100000;let l=F.landInfo(s,'farm'),g=F.landInfo(s,'garden');assert.equal(l.level,1);assert.equal(l.cost,F.landCosts[0]);let c=s.coins;
 for(let i=s.animals.length;i<l.animalCap;i++)assert.ok(act(s,'buy',{kind:'chicken'}));assert.equal(act(s,'buy',{kind:'chicken'}),false);
 c=s.coins;assert.ok(act(s,'landExpand',{zone:'farm'}));let bigger=F.landInfo(s,'farm');assert.equal(s.coins,c-l.cost);assert.ok(bigger.animalCap>l.animalCap);assert.ok(bigger.grassCap>l.grassCap);assert.equal(F.landInfo(s,'garden').level,g.level);assert.ok(act(s,'buy',{kind:'chicken'}));s.stock={egg:8};assert.ok(act(s,'build',{kind:'mill'}));assert.equal(F.factoryBatch(s,'mill'),2);assert.ok(act(s,'process',{kind:'mill'}));assert.equal(s.factory.mill.pending,2);assert.equal(s.stock.egg,6);
 for(let level=2;level<5;level++)assert.ok(act(s,'landExpand',{zone:'farm'}));assert.equal(F.landInfo(s,'farm').level,5);assert.equal(act(s,'landExpand',{zone:'farm'}),false);assert.equal(F.factoryBatch(s,'mill'),5);
 const locked=make(0);locked.coins=999999;assert.equal(act(locked,'landExpand',{zone:'garden'}),false);assert.equal(act(locked,'automationBuy',{kind:'dog',zone:'garden'}),false);
});
test('night fast forward advances business timers only for work actually performed and still interrupts exactly at invasion',()=>{
 const s=make();s.dayClock=360;s.nextWolf=24;s.nextHornet=null;s.business.weather.until=30;s.business.nextOrder=30;s.business.orders=[makeOrder(s,1,'egg',3,75,30)];
 let plan=F.beginNightSkip(s),r=F.advanceNightSkip(s,plan,3,()=>.5);assert.equal(r.interrupted,true);assert.ok(Math.abs(s.time-24)<1e-7);assert.equal(s.business.weather.kind,'sun');assert.equal(s.business.orders[0].status,'available');assert.equal(s.business.orders.length,1);assert.equal(s.wolves.length,1);
});
