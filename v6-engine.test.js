/* V6 town construction tests. Run: node --test v6-engine.test.js */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('./dist/engine.js'),rng=()=>.5;
const make=()=>{const s=F.newGame(F.sandboxIndex,rng,{unlocked:17});s.animals=[];s.nextWolf=s.nextHornet=null;return s};
const act=(s,type,o={},r=rng)=>F.dispatch(s,{type,...o},r);
const tick=(s,n,r=rng)=>{while(n>1e-8){let d=Math.min(n,30);F.update(s,d,r);n-=d}};
const info=(s,id)=>F.townInfo(s).buildings.find(b=>b.id===id);
const load=(s,m)=>{for(const [k,n] of Object.entries(m))s.stock[k]=Math.max(s.stock[k]||0,n)};
const build=(s,id)=>{const b=info(s,id);s.coins=100000;load(s,b.materials);assert.ok(act(s,'townBuild',{id}),id);tick(s,b.duration+.1);assert.equal(info(s,id).status,'complete',id)};
const town=(s,ids)=>{for(const id of ids)build(s,id)};
test('town exists only in endless mode and six public buildings form a progressive long-term economy',()=>{
 const c=F.newGame(5,rng,{unlocked:17}),ci=F.townInfo(c);assert.equal(ci.enabled,false);assert.equal(act(c,'townBuild',{id:'market'}),false);assert.equal(act(c,'townResearch',{kind:'speed'}),false);
 const s=make(),i=F.townInfo(s);assert.equal(i.enabled,true);assert.deepEqual(i.buildings.map(b=>b.id),['market','windmill','bridge','research','clinic','park']);assert.ok(i.buildings.every(b=>b.status==='empty'&&Object.keys(b.materials).length>=3));
 assert.ok(i.buildings.reduce((a,b)=>a+b.cost,0)>=70000);assert.ok(i.buildings.reduce((a,b)=>a+b.duration,0)>=1000);
 assert.ok(info(s,'windmill').locked&&info(s,'bridge').locked&&info(s,'research').locked&&info(s,'park').locked);
 assert.equal(F.marketPrice(c,'egg'),F.items.egg.price);assert.equal(F.tripSeconds(c),36);assert.equal(F.productionInterval(c,'chicken',rng),20);
});
test('construction charges all materials and coins atomically, no purchase or duplicate without eligibility',()=>{
 const s=make(),b=info(s,'market');s.coins=b.cost-1;load(s,b.materials);let before=F.snapshot(s);
 assert.equal(act(s,'townBuild',{id:'market'}),false);assert.deepEqual(s.stock,before.stock);assert.equal(s.coins,before.coins);
 s.coins=b.cost+5;s.stock.egg=b.materials.egg-1;before=F.snapshot(s);assert.equal(act(s,'townBuild',{id:'market'}),false);assert.equal(s.coins,before.coins);assert.deepEqual(s.stock,before.stock);
 s.stock.egg=b.materials.egg;assert.ok(info(s,'market').canBuild);assert.ok(act(s,'townBuild',{id:'market'}));assert.equal(s.coins,5);assert.deepEqual(s.stock,{});assert.equal(info(s,'market').status,'building');assert.equal(F.townInfo(s).activeBuild,'market');assert.ok(info(s,'market').remaining>0);
 assert.equal(act(s,'townBuild',{id:'market'}),false);assert.equal(act(s,'townBuild',{id:'bridge'}),false);assert.equal(act(s,'townBuild',{id:'missing'}),false);
});
test('construction timer progresses with world time, pauses, and applies market bonus only on completion',()=>{
 const s=make(),b=info(s,'market');s.coins=10000;load(s,b.materials);assert.ok(act(s,'townBuild',{id:'market'}));assert.equal(F.townInfo(s).effects.marketBonus,0);
 tick(s,30);assert.ok(Math.abs(info(s,'market').remaining-(b.duration-30))<1e-6);assert.ok(info(s,'market').progress>.24&&info(s,'market').progress<.26);
 act(s,'pause');const rem=info(s,'market').remaining;tick(s,30);assert.equal(info(s,'market').remaining,rem);act(s,'pause');
 tick(s,b.duration-30-.4);assert.equal(info(s,'market').status,'building');tick(s,.6);assert.equal(info(s,'market').status,'complete');assert.equal(F.townInfo(s).activeBuild,null);assert.equal(info(s,'market').progress,1);assert.equal(F.townInfo(s).effects.marketBonus,.03);assert.equal(F.marketPrice(s,'cheese'),Math.round(F.items.cheese.price*1.03));assert.equal(info(s,'windmill').locked,false);
});
test('prerequisites, one concurrent build, modest windmill bonus and bridge route are real',()=>{
 const s=make();s.coins=100000;load(s,info(s,'research').materials);assert.equal(act(s,'townBuild',{id:'research'}),false);
 build(s,'market');const w=info(s,'windmill');s.factory.mill.level=1;const oldFactory=F.factorySeconds(s,'mill');load(s,w.materials);assert.ok(act(s,'townBuild',{id:'windmill'}));load(s,info(s,'bridge').materials);assert.equal(act(s,'townBuild',{id:'bridge'}),false);assert.equal(F.productionInterval(s,'chicken',rng),20);
 tick(s,w.duration+.1);assert.equal(F.productionInterval(s,'chicken',rng),20);assert.ok(Math.abs(F.factorySeconds(s,'mill')-oldFactory*.95)<1e-7);assert.equal(F.townInfo(s).effects.productionBonus,.05);
 const b=info(s,'bridge');load(s,b.materials);assert.ok(act(s,'townBuild',{id:'bridge'}));assert.equal(F.townInfo(s).route.kind,'road');assert.equal(F.tripSeconds(s),36);
 tick(s,b.duration-5);s.stock.egg=4;assert.ok(act(s,'ship',{cargo:{egg:4}}));assert.equal(s.truck.total,36);
 tick(s,6);assert.equal(info(s,'bridge').status,'complete');assert.equal(F.townInfo(s).route.kind,'bridge');assert.equal(F.townInfo(s).route.unlocked,true);assert.equal(F.townInfo(s).effects.tripReduction,.12);assert.ok(Math.abs(F.tripSeconds(s)-31.68)<1e-7);assert.equal(s.truck.total,36);assert.ok(s.truck.left>29&&s.truck.left<31);assert.equal(info(s,'research').locked,false);
});
test('market unlocks truly premium random orders, guaranteed higher per-item reward locked at shipment and persisted',()=>{
 const s=make();build(s,'market');s.business.orders=[];s.business.nextOrder=s.time+.01;s.stock={egg:10};tick(s,.2,()=>.20);
 const premium=F.businessInfo(s).orders.find(o=>o.premium);assert.ok(premium);assert.ok(premium.price>=F.items[premium.item].price*1.55);assert.ok(premium.bonus>0);
 s.stock[premium.item]=premium.qty;assert.ok(act(s,'orderAccept',{id:String(premium.id)}));const q=F.cargoQuote(s,{[premium.item]:premium.qty});assert.ok(q.orderBonus>0);assert.ok(q.matchedOrderIds.includes(premium.id));assert.ok(act(s,'ship',{cargo:{[premium.item]:premium.qty}}));
 let copy=F.migrate(F.snapshot(s)),c=copy.coins;assert.equal(F.businessInfo(copy).orders.find(o=>o.id===premium.id).premium,true);assert.equal(copy.truck.value,q.value);tick(copy,F.tripSeconds(copy)+.3);assert.equal(copy.coins,c+q.value);assert.equal(copy.business.orders.find(o=>o.id===premium.id).status,'completed');
});
test('research station unlocks three limited, independent, paid improvements with measurable effects',()=>{
 const s=make();assert.equal(act(s,'townResearch',{kind:'speed'}),false);town(s,['market','windmill','bridge','research']);assert.ok(F.townInfo(s).researchUnlocked);
 s.coins=200000;s.factory.mill.level=1;const base=F.factorySeconds(s,'mill'),oldProfile=F.snapshot(s.profile);
 for(const kind of ['speed','double','craft']){for(let j=0;j<3;j++){const r=F.townInfo(s).research.find(r=>r.kind===kind);load(s,r.materials);const c=s.coins;assert.ok(act(s,'townResearch',{kind}));assert.equal(s.coins,c-r.cost);for(const k of Object.keys(r.materials))assert.equal(s.stock[k],undefined)}assert.equal(act(s,'townResearch',{kind}),false)}
 const e=F.townInfo(s).effects;assert.equal(e.geneticsSpeed,.06);assert.equal(e.geneticsDouble,.045);assert.equal(e.craftReduction,.06);assert.ok(Math.abs(F.productionInterval(s,'chicken',rng)-20*.94)<1e-7);assert.ok(Math.abs(F.factorySeconds(s,'mill')-base*.94)<1e-7);
 assert.deepEqual(oldProfile,s.profile);s.area='farm';assert.ok(act(s,'buy',{kind:'chicken'}));s.animals[0].nextProduce=.01;s.animals[0].hunger=100;tick(s,.2,()=>.01);assert.equal(s.drops.filter(d=>d.kind==='egg').length,2);
 const campaign=F.newGame(0,rng,s.profile);assert.equal(F.townInfo(campaign).enabled,false);assert.equal(F.productionInterval(campaign,'chicken',rng),20);
});
test('park records achievement trophies once without free money or repeated reward',()=>{
 const s=make();town(s,['market','windmill','bridge','research','clinic']);s.stats.earned=50001;s.stats.captured=25;s.stats.sold={egg:299};tick(s,1);
 assert.equal(F.townInfo(s).trophiesUnlocked,false);assert.ok(F.townInfo(s).trophies.every(t=>!t.unlocked));
 const p=info(s,'park');load(s,p.materials);s.coins=100000;assert.ok(act(s,'townBuild',{id:'park'}));const money=s.coins;tick(s,p.duration+.1);
 const ts=F.townInfo(s).trophies;assert.ok(ts.find(x=>x.id==='founder').unlocked);assert.ok(ts.find(x=>x.id==='trader').unlocked);assert.ok(ts.find(x=>x.id==='guardian').unlocked);assert.equal(ts.find(x=>x.id==='harvest').unlocked,false);assert.equal(s.coins,money);
 s.stats.sold.egg=300;tick(s,.2);const earned=F.townInfo(s).trophies.find(x=>x.id==='harvest').earnedAt;assert.ok(earned>0);tick(s,1);assert.equal(F.townInfo(s).trophies.find(x=>x.id==='harvest').earnedAt,earned);
 const restored=F.migrate(F.snapshot(s));assert.equal(F.townInfo(restored).trophies.find(x=>x.id==='harvest').earnedAt,earned);
});
test('old V5 saves initialize town without touching finance, inventory or existing business upgrades; construction persists',()=>{
 const s=make();s.coins=88888;s.stock={egg:12,flour:6,cake:4};s.time=50;s.dayClock=50;s.business.land.farm=3;s.business.automation.farm.collector.owned=true;
 delete s.town;F.migrate(s);assert.equal(F.townInfo(s).completed,0);assert.equal(s.coins,88888);assert.deepEqual(s.stock,{egg:12,flour:6,cake:4});assert.equal(s.business.land.farm,3);assert.equal(s.business.automation.farm.collector.owned,true);assert.equal(s.dayClock,50);
 assert.ok(act(s,'townBuild',{id:'market'}));tick(s,20);const rem=info(s,'market').remaining,c=s.coins;const restored=F.migrate(F.snapshot(s));assert.equal(info(restored,'market').status,'building');assert.equal(info(restored,'market').remaining,rem);assert.equal(restored.coins,c);tick(restored,rem+.3);assert.equal(info(restored,'market').status,'complete');assert.equal(restored.coins,c);
});
test('night skip counts actual construction work only and interrupts precisely at invasion',()=>{
 const s=make();s.animals=F.newGame(F.sandboxIndex,rng,{unlocked:17}).animals.slice(0,1);s.dayClock=360;s.nextWolf=24;s.nextHornet=null;s.coins=99999;const b=info(s,'market');load(s,b.materials);assert.ok(act(s,'townBuild',{id:'market'}));s.town.buildings.market.endsAt=30;
 const plan=F.beginNightSkip(s),r=F.advanceNightSkip(s,plan,3,rng);assert.equal(r.interrupted,true);assert.ok(Math.abs(s.time-24)<1e-7);assert.equal(info(s,'market').status,'building');assert.ok(Math.abs(info(s,'market').remaining-6)<1e-7);
 F.switchArea(s,'farm');const wolf=s.wolves[0];assert.ok(act(s,'capture',{cage:'iron',x:wolf.x,y:wolf.y}));s.nextWolf=null;const plan2=F.beginNightSkip(s);const r2=F.advanceNightSkip(s,plan2,3,rng);assert.equal(r2.interrupted,false);assert.equal(info(s,'market').status,'complete');
});

test('endless starts from 300 coins and two chickens; campaign level balances are unchanged',()=>{
 const p=F.normalizeProfile(),s=F.newGame(F.sandboxIndex,rng,p);
 assert.equal(s.coins,300);assert.equal(s.campaignGoldClaimed,0);assert.equal(s.animals.length,2);assert.ok(s.animals.every(a=>a.kind==='chicken'));assert.equal(F.newGame(1,rng,p).coins,F.levels[1].coins);
 let firstSale=null;
 for(let i=0;i<300;i++){
   for(const a of s.animals)if(a.hunger<72&&!s.grass.some(g=>Math.hypot(g.x-a.x,g.y-a.y)<.055)){if(!s.water&&s.coins>=20)act(s,'refill');if(s.water)act(s,'plant',{x:a.x,y:a.y})}
   for(const wolf of [...s.wolves])if(s.coins>=100)act(s,'capture',{cage:'wood',x:wolf.x,y:wolf.y},()=>.2);
   for(const d of [...s.drops])act(s,'collect',{id:d.id});
   if(s.truck.phase==='idle'&&Object.keys(s.stock).length){const cargo={};let remaining=F.truckCapacity(s);for(const [k,n] of Object.entries(s.stock)){let q=Math.min(n,Math.floor(remaining/F.items[k].weight));if(q){cargo[k]=q;remaining-=q*F.items[k].weight}}if(Object.keys(cargo).length)act(s,'ship',{cargo})}
   F.update(s,1,()=>.2);if(firstSale===null&&s.stats.earned>0)firstSale=s.time;
 }
 assert.ok(firstSale!==null&&firstSale<90);assert.ok(s.animals.length>0);assert.ok(s.stats.earned>0);assert.ok(s.coins>=0);
});
test('campaign capital is best-star cumulative, first-clear and upgrade deltas apply once only',()=>{
 const p=F.normalizeProfile(),s=F.newGame(F.sandboxIndex,rng,p);
 assert.equal(F.campaignGoldFor(0,1),120);assert.equal(F.campaignGoldFor(0,2),150);assert.equal(F.campaignGoldFor(0,3),180);assert.equal(F.campaignGoldFor(18,3),0);assert.equal(F.campaignGoldFor(null,3),0);assert.equal(F.campaignGoldFor(1,0),0);
 F.clearReward(p,0,1);assert.equal(F.campaignGold(p),120);assert.equal(F.applyCampaignGold(s,p),120);assert.equal(s.coins,420);assert.equal(F.applyCampaignGold(s,p),0);
 F.clearReward(p,0,1);assert.equal(F.applyCampaignGold(s,p),0);F.clearReward(p,0,3);assert.equal(F.applyCampaignGold(s,p),60);assert.equal(s.coins,480);
 F.clearReward(p,1,2);assert.equal(F.campaignGold(p),350);F.applyProfile(s,p);assert.equal(s.coins,650);assert.equal(F.applyCampaignGold(s,p),0);
 const copy=F.newGame(F.sandboxIndex,rng,p);assert.equal(copy.coins,650);assert.equal(copy.campaignGoldClaimed,350);
 const c=F.newGame(2,rng,p),before=c.coins;assert.equal(F.applyCampaignGold(c,p),0);assert.equal(c.coins,before);
 for(let i=0;i<18;i++)F.clearReward(p,i,3);assert.equal(F.campaignGold(p),6300);assert.equal(F.newGame(F.sandboxIndex,rng,p).coins,6600);
});
test('existing endless save receives historical reward once and preserves prior assets',()=>{
 const p=F.normalizeProfile({unlocked:3,stars:{0:3,1:1,2:2}}),s=F.newGame(F.sandboxIndex,rng,p);
 s.coins=2500;s.stock={egg:4};s.time=100;s.dayClock=100;let animals=F.snapshot(s.animals),town=F.snapshot(s.town);delete s.campaignGoldClaimed;
 const reward=F.campaignGold(p);F.migrate(s);assert.equal(s.coins,2500+reward);assert.equal(s.campaignGoldClaimed,reward);assert.deepEqual(s.animals,animals);assert.deepEqual(s.stock,{egg:4});assert.deepEqual(s.town,town);assert.equal(s.time,100);
 F.migrate(s);assert.equal(s.coins,2500+reward);const restored=F.migrate(F.snapshot(s));assert.equal(restored.coins,s.coins);assert.equal(F.applyCampaignGold(restored,p),0);
 const lesser=F.normalizeProfile({unlocked:1,stars:{0:1}});assert.equal(F.applyCampaignGold(restored,lesser),0);assert.equal(F.applyCampaignGold(restored,p),0);
});
