/* 晴野物语 - 独立游戏逻辑。无 DOM、无网络、可在 Node 中测试。 */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.FarmCore=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION=1;
const Prog=typeof module==="object"&&module.exports?require("./progression-v14.js"):globalThis.FarmProgressionV14;
const Tutorial=typeof module==="object"&&module.exports?require("./tutorial-v14.js"):globalThis.FarmTutorialV14;
const animals={
 chicken:{name:"小鸡",icon:"🐔",cost:100,product:"egg",interval:20,speed:.048,hungerRate:.42,price:50},
 sheep:{name:"绵羊",icon:"🐑",cost:650,product:"wool",interval:35,speed:.034,hungerRate:.34,price:325},
 cow:{name:"奶牛",icon:"🐄",cost:1800,product:"milk",interval:50,speed:.027,hungerRate:.28,price:900},
 silkworm:{name:"蚕宝宝",icon:"🐛",cost:1500,product:"cocoon",interval:55,speed:.018,hungerRate:.31,price:750},
 bee:{name:"蜜蜂",icon:"🐝",cost:950,product:"honey",interval:42,speed:.065,hungerRate:.24,price:475}
};
const items={
 egg:{name:"鸡蛋",icon:"🥚",price:45,weight:1},wool:{name:"羊毛",icon:"🧶",price:155,weight:2},
 milk:{name:"牛奶",icon:"🥛",price:260,weight:2},flour:{name:"蛋粉",icon:"🌾",price:100,weight:1},
 cake:{name:"蛋糕",icon:"🧁",price:210,weight:1},yarn:{name:"毛线",icon:"🧵",price:310,weight:2},
 cloth:{name:"布料",icon:"🧣",price:630,weight:2},butter:{name:"奶油",icon:"🧈",price:510,weight:2},
 cheese:{name:"奶油蛋糕",icon:"🎂",price:1200,weight:2},wolf:{name:"捕获的狼",icon:"🐺",price:550,weight:3},
 cocoon:{name:"蚕茧",icon:"🧶",price:260,weight:2},silk:{name:"丝线",icon:"🧶",price:560,weight:2},honey:{name:"蜂蜜",icon:"🍯",price:175,weight:1},honeyjar:{name:"蜂蜜罐",icon:"🍯",price:360,weight:1},hornet:{name:"捕获的胡蜂",icon:"🐝",price:550,weight:3},silkcloth:{name:"丝绸",icon:"🧣",price:1150,weight:2},honeycake:{name:"蜂蜜糕",icon:"🍯",price:2300,weight:1}
};
const factories={
 mill:{name:"蛋粉坊",icon:"🏡",input:"egg",output:"flour",cost:250,seconds:18,side:"left"},
 bakery:{name:"烘焙坊",icon:"🧁",input:"flour",output:"cake",cost:550,seconds:26,side:"left"},
 spinner:{name:"纺织坊",icon:"🧶",input:"wool",output:"yarn",cost:800,seconds:24,side:"left"},
 loom:{name:"织布坊",icon:"🧣",input:"yarn",output:"cloth",cost:1250,seconds:38,side:"right"},
 creamery:{name:"奶油坊",icon:"🥛",input:"milk",output:"butter",cost:1000,seconds:28,side:"right"},
 cheesehouse:{name:"蛋糕坊",icon:"🎂",input:"butter",inputs:{egg:2,butter:1},output:"cheese",cost:1900,seconds:42,side:"right"},
 silkhouse:{name:"丝线工坊",icon:"🏠",input:"cocoon",output:"silk",cost:2600,seconds:48,side:"left"},
 apiary:{name:"蜂蜜灌装坊",icon:"🏠",input:"honey",output:"honeyjar",cost:1350,seconds:32,side:"right"},
 silkloom:{name:"丝绸织坊",icon:"🏠",input:"silk",output:"silkcloth",cost:3300,seconds:48,side:"left"},
 honeybakery:{name:"蜂蜜糕坊",icon:"🏠",input:"honeyjar",inputs:{cheese:1,honeyjar:1},output:"honeycake",cost:2800,seconds:42,side:"right"}
};
// Keep legacy item/factory IDs to preserve stock, drops, in-flight production, upgrades and achievements.
function factoryInputs(k){const f=typeof k==="string"?factories[k]:k;return f?{...(f.inputs||{[f.input]:1})}:{}}
function factoryReadyBatch(s,k){if(!factories[k]||!s.factory[k])return 0;const req=factoryInputs(k);return Math.max(0,Math.min(factoryBatch(s,k),...Object.entries(req).map(([item,n])=>Math.floor(count(s,item)/n))))}
const levels=[
 {name:"鸡鸣小院",desc:"种草、养鸡、收蛋，第一次把货送到商场。",coins:300,animals:{chicken:2},goals:[["collect","egg",6],["sold","egg",3]],target:240,wolfEvery:0},
 {name:"加工起步",desc:"蛋粉坊开工，尝试让农产品增值。",coins:480,animals:{chicken:3},goals:[["collect","flour",5],["sold","flour",3]],target:360,wolfEvery:0},
 {name:"小心野狼",desc:"狼会偷动物，木笼有概率，铁笼稳定捕获。",coins:650,animals:{chicken:3},goals:[["capture","wolf",1],["collect","egg",8],["sold","egg",4]],target:400,wolfEvery:55},
 {name:"羊毛生意",desc:"养羊，搭建纺织加工链。",coins:1250,animals:{chicken:2,sheep:1},goals:[["collect","yarn",4],["sold","yarn",3]],target:540,wolfEvery:75},
 {name:"奶香牧场",desc:"鸡蛋与奶油合成奶油蛋糕，升级运输。",coins:2200,animals:{chicken:2,cow:1},goals:[["collect","butter",4],["collect","cheese",2],["sold","cheese",2]],target:720,wolfEvery:85},
 {name:"丰收市集",desc:"同时完成三条完整生产链。",coins:3500,animals:{chicken:3,sheep:2,cow:1},goals:[["sold","cake",4],["sold","cloth",3],["sold","cheese",3],["capture","wolf",2]],target:1000,wolfEvery:95},
 {name:"桑叶小苑",desc:"解锁蚕宝宝，探索蚕茧的价值。",coins:3400,animals:{silkworm:1,chicken:2},goals:[["collect","cocoon",5],["sold","cocoon",3]],target:580,wolfEvery:100},
 {name:"丝织工坊",desc:"丝线工坊开张，制作丝线。",coins:4600,animals:{silkworm:2},goals:[["collect","silk",4],["sold","silk",3]],target:850,wolfEvery:100},
 {name:"桑林商会",desc:"用蚕茧与蛋糕打通桑林商路。",coins:5600,animals:{silkworm:2,chicken:3},goals:[["sold","silk",4],["sold","cake",4]],target:1050,wolfEvery:95},
 {name:"花海蜂场",desc:"解锁蜜蜂，寻找花蜜。",coins:2200,animals:{bee:3},goals:[["collect","honey",10],["sold","honey",6],["capture","hornet",1]],target:800,wolfEvery:105},
 {name:"甜蜜罐装",desc:"开放蜂蜜灌装坊，制作瓶装蜂蜜。",coins:3300,animals:{bee:4},goals:[["collect","honeyjar",8],["sold","honeyjar",5]],target:950,wolfEvery:100},
 {name:"花果集市",desc:"蜂蜜与奶油蛋糕共同经营。",coins:5200,animals:{chicken:2,bee:3,cow:2},goals:[["sold","honeyjar",6],["sold","cheese",4]],target:950,wolfEvery:95},
 {name:"山谷牧场",desc:"羊毛、奶油蛋糕与蜂蜜的山谷贸易。",coins:7800,animals:{chicken:3,sheep:3,cow:2,bee:3},goals:[["sold","cloth",6],["sold","cheese",5],["sold","honeyjar",5]],target:1200,wolfEvery:90},
 {name:"山路运输",desc:"扩大物流容量，升级丝绸织坊。",coins:10500,animals:{chicken:3,silkworm:3,cow:2,sheep:2},goals:[["sold","silkcloth",6],["sold","cheese",6],["sold","cloth",6]],target:1350,wolfEvery:90},
 {name:"边境守卫",desc:"守护农场，同时完成狼与农产品订单。",coins:8500,animals:{chicken:4,sheep:3,silkworm:2},goals:[["capture","wolf",5],["sold","cake",6],["sold","silk",4]],target:1300,wolfEvery:65},
 {name:"丰收大道",desc:"五种动物同时经营，丰富商场货物。",coins:12500,animals:{chicken:3,sheep:2,cow:2,silkworm:2,bee:3},goals:[["sold","cake",8],["sold","cloth",7],["sold","honeycake",8]],target:1500,wolfEvery:85},
 {name:"王国贸易",desc:"加工高价值产品，完成远方大订单。",coins:15000,animals:{chicken:4,sheep:3,cow:3,silkworm:3,bee:3},goals:[["sold","cheese",10],["sold","silkcloth",10],["sold","honeycake",10]],target:1800,wolfEvery:80},
 {name:"金穗庄园",desc:"五大产业的终极经营挑战。",coins:18000,animals:{chicken:4,sheep:3,cow:3,silkworm:3,bee:4},goals:[["sold","cake",10],["sold","cloth",10],["sold","cheese",10],["sold","silkcloth",10],["sold","honeycake",12],["capture","wolf",3],["capture","hornet",3]],target:2200,wolfEvery:80},
 {name:"自由农场",desc:"无限经营，没有关卡限制。",coins:300,animals:{chicken:2},goals:[],target:0,wolfEvery:360,sandbox:true}
];
// Permanent progression is intentionally independent of in-level coins.
const zoneForAnimal=k=>["silkworm","bee"].includes(k)?"garden":"farm";
const zoneForFactory=k=>["silkhouse","apiary","silkloom","honeybakery"].includes(k)?"garden":"farm";
const zoneOf=e=>e.zone||"farm";
const zoneForItem=k=>{const a=Object.keys(animals).find(a=>animals[a].product===k),f=Object.keys(factories).find(f=>factories[f].output===k);return k==="hornet"?"garden":a?zoneForAnimal(a):f?zoneForFactory(f):"farm"};
const stationRules={silkworm:{name:"蚕茧房",capacity:3,yield:3,item:"cocoon",base:250,position:{x:.09,y:.86}},bee:{name:"蜂箱",capacity:4,yield:2,item:"honey",base:220,position:{x:.91,y:.86}}};
function newStations(){return {silkworm:[0],bee:[0]}}
function stationCost(s,k){const r=stationRules[k],n=s.stations[k].length;return Math.round(r.base*Math.pow(1.65,n-1)/10)*10}
function stationBuy(s,k){if(s.area!=="garden"||!stationRules[k]||!available(s,"animal",k)||s.stations[k].length>=6)return false;if(!spend(s,stationCost(s,k)))return false;s.stations[k].push(0);emit(s,"build",stationRules[k].name+" 扩建至 "+s.stations[k].length+" 个");return true}
function stationHarvest(s,k,i,z=s.area){const r=stationRules[k];if(z!=="garden"||!r||!Number.isInteger(i)||s.stations[k][i]!==r.capacity)return false;if(stockWeight(s)+r.yield*items[r.item].weight>capacity(s)){emit(s,"reject","仓库空间不足，满箱产物已保留");return false}deposit(s,r.item,r.yield);s.stats.collected[r.item]=(s.stats.collected[r.item]||0)+r.yield;s.stations[k][i]=0;emit(s,"collect","收获 "+r.yield+" 份"+items[r.item].name,{zone:"garden"});evaluate(s);return true}
function harvestAllStations(s){if(s.area!=="garden"||!areaUnlocked(s))return false;let collected=0,units=0,blocked=0,used=stockWeight(s),limit=capacity(s);for(const [k,r] of Object.entries(stationRules)){if(!available(s,"animal",k))continue;for(let i=0;i<s.stations[k].length;i++){if(s.stations[k][i]!==r.capacity)continue;const weight=r.yield*items[r.item].weight;if(used+weight>limit){blocked++;continue}deposit(s,r.item,r.yield);s.stats.collected[r.item]=(s.stats.collected[r.item]||0)+r.yield;s.stations[k][i]=0;used+=weight;collected++;units+=r.yield}}if(collected){emit(s,"collect","一键收获 "+collected+" 个工作区 · "+units+" 件产物"+(blocked?" · "+blocked+" 个满区保留":""),{zone:"garden",count:units});evaluate(s)}else if(blocked)emit(s,"reject","仓库空间不足，已满工作区保留",{zone:"garden"});return collected>0}

function deliverStation(s,a){const r=stationRules[a.kind],slots=s.stations[a.kind];if(!r||!a.carrying)return;for(let i=0;i<slots.length&&a.carrying>0;i++){const take=Math.min(a.carrying,r.capacity-slots[i]);slots[i]+=take;a.carrying-=take;if(take&&slots[i]===r.capacity)emit(s,"ready",r.name+" 已装满，快来收获！",{zone:"garden"})}}
const areaUnlocked=s=>(levels[s.level].sandbox?s.profile?.unlocked??0:s.level)>=6;
function switchArea(s,area){if(!["farm","garden"].includes(area)||area==="garden"&&!areaUnlocked(s))return false;if(area===s.area)return true;s.waterByArea=s.waterByArea||{farm:s.water,garden:wellCapacity(s)};s.waterByArea[s.area||"farm"]=s.water;s.area=area;s.water=s.waterByArea[area]??wellCapacity(s);return true}
const animalUnlock={chicken:0,sheep:3,cow:4,silkworm:6,bee:9};
const factoryUnlock={mill:1,bakery:2,spinner:3,loom:3,creamery:4,cheesehouse:4,silkhouse:7,apiary:10,silkloom:12,honeybakery:13};
const researchRules={speed:{max:5,cost:[3,5,7,10,13],step:.03},double:{max:5,cost:[4,6,9,12,16],step:.02},factory:{max:3,cost:[4,7,11],step:.03}};
const sandboxIndex=levels.length-1;
function normalizePlayerName(value){if(typeof value!=="string")return "";const s=value.trim().normalize("NFC");return s&&Array.from(s).length<=16&&!/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]/u.test(s)?s:""}
function normalizeProfile(raw={}){raw=raw||{};const p={researchRevision:1,credits:Math.max(0,Math.floor(Number(raw.credits)||0)),unlocked:Math.min(sandboxIndex-1,Math.max(0,Math.floor(Number(raw.unlocked)||0))),stars:{},animals:{},factories:{}};for(const [k,v] of Object.entries(raw.stars||{})){if(Number.isInteger(+k)&&+k>=0&&+k<sandboxIndex&&v>0)p.stars[k]=Math.min(3,Math.floor(v))}if(raw.researchRevision!==1)for(const [i,stars] of Object.entries(p.stars))p.credits+=firstResearchReward(+i,stars)-(3+stars);for(const k of Object.keys(animals)){p.animals[k]={speed:Math.min(5,Math.max(0,Math.floor(Number(raw.animals?.[k]?.speed)||0))),double:Math.min(5,Math.max(0,Math.floor(Number(raw.animals?.[k]?.double)||0)))}}for(const k of Object.keys(factories))p.factories[k]=Math.min(3,Math.max(0,Math.floor(Number(raw.factories?.[k])||0)));const nickname=normalizePlayerName(raw.playerName);if(nickname)p.playerName=nickname;if(nickname||raw.namePrompted===true)p.namePrompted=true;if(raw.townProgression&&Prog)p.townProgression=Prog.normalize(raw.townProgression);if(raw.tutorialV14&&Tutorial)p.tutorialV14=Tutorial.normalize(raw.tutorialV14);if(raw.celebrationV14===true){p.celebrationV14=true;const summary=normalizeEndingSummary(raw.celebrationSummaryV14);if(summary)p.celebrationSummaryV14=summary}return p}
function researchLevel(p,type,k){return type==="factory"?p.factories[k]||0:p.animals[k]?.[type]||0}
function researchCost(p,type,k){const r=researchRules[type];return r?.cost[researchLevel(p,type,k)]??null}
function purchaseResearch(p,type,k){const r=researchRules[type],exists=type==="factory"?Object.hasOwn(factories,k):Object.hasOwn(animals,k);if(!r||!exists)return false;const unlock=type==="factory"?factoryUnlock[k]:animalUnlock[k];if(p.unlocked<unlock)return false;const cost=researchCost(p,type,k);if(cost===null||p.credits<cost)return false;p.credits-=cost;if(type==="factory")p.factories[k]++;else p.animals[k][type]++;return true}
function firstResearchReward(index,stars){return 8+2*Math.max(1,Math.min(3,Math.floor(stars)))+2*Math.floor(index/3)}
function replayResearchReward(index,stars){return firstResearchReward(index,stars)/2}
function clearReward(p,index,stars){if(!Number.isInteger(index)||index<0||index>=sandboxIndex||index>p.unlocked)return 0;stars=clamp(Math.floor(stars),1,3);const prev=p.stars[index]||0;const reward=prev?replayResearchReward(index,stars):firstResearchReward(index,stars);p.stars[index]=Math.max(prev,stars);p.credits+=reward;p.unlocked=Math.max(p.unlocked,Math.min(sandboxIndex-1,index+1));return reward}
function claimCampaignReward(s,p){if(!s.complete||levels[s.level]?.sandbox||s.rewardClaimed)return 0;const L=levels[s.level],stars=s.time<=L.target?3:s.time<=L.target*1.5?2:1;s.rewardClaimed=true;return clearReward(p,s.level,stars)}
function available(s,type,k){const gate=type==="animal"?animalUnlock[k]:factoryUnlock[k];if(gate===undefined)return false;return (levels[s.level].sandbox?(s.profile?.unlocked??0):s.level)>=gate}
function campaignGoldFor(index,stars){if(index==null||index==="")return 0;index=Number(index);stars=Math.floor(Number(stars));if(!Number.isInteger(index)||index<0||index>=sandboxIndex||!Number.isFinite(stars)||stars<1)return 0;return 120+index*20+30*(Math.min(3,stars)-1)}
function campaignGold(profile){let total=0;const stars=profile?.stars||{};for(let i=0;i<sandboxIndex;i++)total+=campaignGoldFor(i,stars[i]);return total}
function applyCampaignGold(s,p=s.profile){if(!s||!levels[s.level]?.sandbox)return 0;const prior=Number.isFinite(s.campaignGoldClaimed)?Math.max(0,Math.floor(s.campaignGoldClaimed)):0,total=campaignGold(p),delta=Math.max(0,total-prior);s.campaignGoldClaimed=Math.max(prior,total);if(delta)s.coins+=delta;return delta}
function applyProfile(s,p){s.profile=normalizeProfile(p);applyCampaignGold(s,s.profile);return s}
const cfg={wellCost:20,waterUses:6,woodCost:100,ironCost:500,woodChance:.40,woodRadius:.135,ironRadius:.19,collectRadius:.20,warehouseBase:48,truckBase:12,truckSeconds:36,factoryMax:8,grassLife:105,dropLife:105};
const upgradeRules={wellLevel:{max:8,base:400},warehouseLevel:{max:15,base:420},truckLevel:{max:12,base:550},truckSpeed:{max:10,base:650}};
function upgradeCost(s,k){return Math.round(upgradeRules[k].base*Math.pow(s[k],1.48)/10)*10}
function factoryCost(s,k){const f=factories[k],lv=s.factory[k].level;return lv===0?f.cost:Math.round(f.cost*(1.5+.6*lv)*Math.sqrt(lv)/10)*10}
function factorySeconds(s,k){return factories[k].seconds/(1+.075*(s.factory[k].level-1))*(1-.03*(s.profile?.factories[k]||0))*(1-townProductionBonus(s))*(1-townCraftReduction(s))}
function tripSeconds(s){return cfg.truckSeconds/(1+.18*(s.truckSpeed-1))*(1-townTripReduction(s))}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* V5 endless-mode business systems. All timers use simulation seconds, including night skip. */
const businessZones=["farm","garden"];
const weatherRules={sun:{name:"晴天",waterCost:1},rain:{name:"小雨",waterCost:1},drought:{name:"干旱",waterCost:2}};
const landCosts=[1200,2800,5600,10000];
const automationRules={
 dog:{name:"牧羊犬",gardenName:"驱蜂护卫",cost:4500,upkeep:45,interval:60,captureChance:.15,description:"减慢入侵者追逐速度；每次入侵有15%概率直接抓获，否则仍需手动捕获。每60秒维护45金币。"},
 collector:{name:"自动收集器",cost:5500,upkeep:2,interval:6,description:"每6秒收集一件附近产物（2金币），花园满站收获需4金币；仓库满时不扣费。"},
 irrigation:{name:"自动灌溉",cost:3800,upkeep:2,interval:10,description:"每10秒为需要饲料的动物种植一格；正常消耗水和打水费用，另付2金币。"}
};
const businessEnabled=s=>!!levels[s.level]?.sandbox;
const validZone=(s,z)=>businessZones.includes(z)&&(z!=="garden"||areaUnlocked(s));
function freshBusiness(t=0){const automation={};for(const z of businessZones){automation[z]={};for(const k of Object.keys(automationRules))automation[z][k]={owned:false,enabled:false,nextAt:t};}
 return {version:1,weather:{kind:"sun",until:t+180,nextRain:t+15},nextOrder:t+25,nextOrderId:1,orders:[],market:{},land:{farm:1,garden:1},automation}}
function ensureBusiness(s){if(!businessEnabled(s))return null;if(!s.business||s.business.version!==1)s.business=freshBusiness(s.time||0);return s.business}
function cleanBusiness(s){if(!businessEnabled(s)){s.business=null;return}const old=s.business;if(!old||old.version!==1){s.business=freshBusiness(s.time||0);return}const t=s.time||0,b=freshBusiness(t);
 if(weatherRules[old.weather?.kind]){b.weather.kind=old.weather.kind;b.weather.until=Number.isFinite(old.weather.until)?old.weather.until:t+180;b.weather.nextRain=Number.isFinite(old.weather.nextRain)?old.weather.nextRain:t+15}
 b.nextOrder=Number.isFinite(old.nextOrder)?old.nextOrder:t+25;b.nextOrderId=Math.max(1,Math.floor(Number(old.nextOrderId)||1));
 const statuses=["available","accepted","inTransit","completed","expired"];for(const o of Array.isArray(old.orders)?old.orders:[]){if(!o||!Object.hasOwn(items,o.item)||!Number.isInteger(o.id)||o.id<1||!Number.isInteger(o.qty)||o.qty<1||!Number.isFinite(o.deadline)||!Number.isInteger(o.price)||o.price<items[o.item].price||!statuses.includes(o.status))continue;if(b.orders.some(x=>x.id===o.id))continue;b.orders.push({id:o.id,item:o.item,qty:o.qty,price:o.price,premium:!!o.premium,deadline:o.deadline,status:o.status,finishedAt:Number.isFinite(o.finishedAt)?o.finishedAt:null});b.nextOrderId=Math.max(b.nextOrderId,o.id+1)}
 for(const [k,v] of Object.entries(old.market||{}))if(Object.hasOwn(items,k)&&Number.isFinite(v?.pressure)&&Number.isFinite(v?.at))b.market[k]={pressure:clamp(v.pressure,0,.25),at:Math.min(t,Math.max(0,v.at))};
 for(const z of businessZones){b.land[z]=clamp(Math.floor(Number(old.land?.[z])||1),1,5);for(const k of Object.keys(automationRules)){const a=old.automation?.[z]?.[k];if(a){b.automation[z][k]={owned:!!a.owned,enabled:!!a.owned&&!!a.enabled,nextAt:Number.isFinite(a.nextAt)?Math.max(t,a.nextAt):t+automationRules[k].interval}}}}
 s.business=b; // restore in-flight order reservation only if its truck actually exists
 const ids=s.truck?.phase==="out"&&Array.isArray(s.truck.orderIds)?new Set(s.truck.orderIds):new Set();for(const o of b.orders)if(o.status==="inTransit"&&!ids.has(o.id)){o.status=o.deadline>t?"accepted":"expired";if(o.status==="expired")o.finishedAt=t}
}
function weatherInfo(s){const b=ensureBusiness(s),w=b?.weather??{kind:"sun",until:s.time||0};return {kind:w.kind,...weatherRules[w.kind],remaining:Math.max(0,w.until-s.time),refillCoins:cfg.wellCost}}
function marketPressure(s,k){const v=ensureBusiness(s)?.market[k];return v?clamp(v.pressure-Math.max(0,s.time-v.at)*.00065,0,.25):0}
function marketPrice(s,k){if(!Object.hasOwn(items,k))return 0;return Math.max(1,Math.round(items[k].price*(1+(townMarketBonus(s)))*(1-marketPressure(s,k))))}
function recordSale(s,cargo){const b=ensureBusiness(s);if(!b)return;for(const [k,n] of Object.entries(cargo)){if(n>0&&Object.hasOwn(items,k))b.market[k]={pressure:Math.min(.25,marketPressure(s,k)+n*.012),at:s.time}}}
function landInfo(s,z=s.area){const zone=businessZones.includes(z)?z:"farm",b=ensureBusiness(s),level=b?.land[zone]||1,max=5,n=level-1,animalsHere=s.animals.filter(a=>zoneOf(a)===zone).length,grassHere=s.grass.filter(g=>zoneOf(g)===zone).length;return {zone,level,max,cost:b&&level<max?landCosts[level-1]:null,animalCap:(zone==="farm"?18:12)+n*(zone==="farm"?6:4),grassCap:18+n*8,buildingBatchBonus:b?n:0,animals:animalsHere,grass:grassHere,unlocked:validZone(s,zone)}}
function factoryBatch(s,k){const lv=s.factory[k]?.level||0;if(lv===0)return 0;return lv+(ensureBusiness(s)?landInfo(s,zoneForFactory(k)).buildingBatchBonus:0)}
function landExpand(s,z=s.area){const b=ensureBusiness(s);if(!b||!validZone(s,z))return false;const l=landInfo(s,z);if(l.cost===null||!spend(s,l.cost))return false;b.land[z]++;emit(s,"build",(z==="farm"?"牧场":"花园")+"扩建 Lv."+b.land[z],{zone:z});return true}
function automationInfo(s,k,z=s.area){const b=ensureBusiness(s),rule=automationRules[k],a=b?.automation[z]?.[k];if(!rule)return null;return {kind:k,owned:!!a?.owned,enabled:!!a?.enabled,cost:rule.cost,name:z==="garden"&&rule.gardenName?rule.gardenName:rule.name,description:rule.description,upkeep:rule.upkeep,interval:rule.interval,nextIn:Math.max(0,(a?.nextAt||0)-s.time),unlocked:validZone(s,z)}}
function automationBuy(s,k,z=s.area){const b=ensureBusiness(s),rule=automationRules[k];if(!b||!Object.hasOwn(automationRules,k)||!validZone(s,z)||b.automation[z][k].owned||!spend(s,rule.cost))return false;const a=b.automation[z][k];a.owned=a.enabled=true;a.nextAt=s.time+rule.interval;emit(s,"build",automationInfo(s,k,z).name+" 已启用",{zone:z});return true}
function automationToggle(s,k,z=s.area){const b=ensureBusiness(s);if(!b||!Object.hasOwn(automationRules,k)||!validZone(s,z)||!b.automation[z][k].owned)return false;const a=b.automation[z][k];a.enabled=!a.enabled;if(a.enabled)a.nextAt=s.time+automationRules[k].interval;emit(s,"info",automationInfo(s,k,z).name+(a.enabled?" 已开启":" 已暂停"),{zone:z});return true}
function dogActive(s,z){const a=ensureBusiness(s)?.automation[z]?.dog;return !!(a?.owned&&a.enabled)}
function orderResearchReward(o){return o.premium?5:1}
function orderView(s,o){return {...o,researchReward:orderResearchReward(o),key:o.item,name:items[o.item].name,remaining:Math.max(0,o.deadline-s.time),bonus:Math.max(0,(o.price-marketPrice(s,o.item))*o.qty),canAccept:o.status==="available"&&o.deadline-s.time>=tripSeconds(s)-1e-7&&o.qty*items[o.item].weight<=truckCapacity(s)}}
function businessInfo(s){const b=ensureBusiness(s),automation={},land={};for(const z of businessZones){automation[z]={};for(const k of Object.keys(automationRules))automation[z][k]=automationInfo(s,k,z);land[z]=landInfo(s,z)}
 return {enabled:!!b,weather:weatherInfo(s),orders:(b?.orders||[]).map(o=>orderView(s,o)),automation,land,market:Object.fromEntries(Object.keys(items).map(k=>[k,{price:marketPrice(s,k),base:items[k].price,pressure:marketPressure(s,k)}])),nextOrder:Math.max(0,(b?.nextOrder||s.time)-s.time)}}
function availableOrderItems(s){const out=new Set();for(const a of s.animals)if(available(s,"animal",a.kind)&&count(s,animals[a.kind].product)>=0)out.add(animals[a.kind].product);
 for(const [k,n] of Object.entries(s.stock))if(n>0&&Object.hasOwn(items,k)&&!["wolf","hornet"].includes(k))out.add(k);
 for(const [k,b] of Object.entries(s.factory))if(b.level>0&&Object.hasOwn(factories,k))out.add(factories[k].output);
 if(!out.size)for(const [k,a] of Object.entries(animals))if(available(s,"animal",k))out.add(a.product);
 return [...out].filter(k=>items[k].weight<=truckCapacity(s)/2)}
function nextOrder(s,random){const b=ensureBusiness(s);if(!b)return;const active=b.orders.filter(o=>["available","accepted","inTransit"].includes(o.status));if(active.length>=3)return;
 let candidates=availableOrderItems(s);const unused=candidates.filter(k=>!active.some(o=>o.item===k));if(unused.length)candidates=unused;if(!candidates.length)return;
 const k=candidates[Math.min(candidates.length-1,Math.floor(clamp(random(),0,1)*candidates.length))],limit=Math.min(7,Math.floor(truckCapacity(s)/items[k].weight)),qty=Math.min(limit,2+Math.floor(clamp(random(),0,.999999)*4)),premium=townDone(s,"market")&&clamp(random(),0,1)<.35,price=Math.ceil(items[k].price*(premium?1.60+clamp(random(),0,1)*.18:1.32+clamp(random(),0,1)*.18)),deadline=s.time+165+Math.floor(clamp(random(),0,1)*105);
 b.orders.push({id:b.nextOrderId++,item:k,qty,price,premium,deadline,status:"available",finishedAt:null});emit(s,"order","新限时订单："+items[k].name+" ×"+qty)}
function orderAccept(s,id){const b=ensureBusiness(s),o=b?.orders.find(o=>String(o.id)===String(id));if(!o||!orderView(s,o).canAccept)return false;o.status="accepted";emit(s,"order","已接受订单："+items[o.item].name+" ×"+o.qty+"，请在期限前送达");return true}
function cargoQuote(s,cargo={},departureDelay=0){
 let weight=0,baseValue=0,valid=true;const good={},prices={};if(cargo===null||typeof cargo!=="object"||Array.isArray(cargo))cargo={};
 for(const [k,n] of Object.entries(cargo)){if(!Object.hasOwn(items,k)||!Number.isInteger(n)||n<0||n>count(s,k)){valid=false;continue}if(n){good[k]=n;weight+=n*items[k].weight;prices[k]=marketPrice(s,k);baseValue+=n*prices[k]}}
 if(!weight||weight>truckCapacity(s))valid=false;
 const remaining={...good},matchedOrderIds=[];let orderBonus=0;
 const b=ensureBusiness(s);if(valid&&b)for(const o of [...b.orders].filter(o=>o.status==="accepted").sort((a,b)=>a.deadline-b.deadline)){if(o.deadline+1e-6<s.time+Math.max(0,Number(departureDelay)||0)+tripSeconds(s)||(remaining[o.item]||0)<o.qty)continue;remaining[o.item]-=o.qty;matchedOrderIds.push(o.id);orderBonus+=Math.max(0,(o.price-prices[o.item])*o.qty)}
 return {valid,weight,baseValue,orderBonus,value:baseValue+orderBonus,total:baseValue+orderBonus,matchedOrderIds,prices,cargo:good}
}
/* Quote a next shipment using exactly the same order-priority / value-density fill policy as the load button. */
function autoFillCargo(s,departureDelay=0){
 const cargo={};let remain=truckCapacity(s);const wait=Math.max(0,Number(departureDelay)||0),orders=ensureBusiness(s)?.orders||[];
 for(const o of [...orders].filter(o=>o.status==="accepted"||o.status==="active").sort((a,b)=>a.deadline-b.deadline)){
  const k=o.item,v=items[k];if(v&&o.qty<=count(s,k)-(cargo[k]||0)&&o.qty*v.weight<=remain&&o.deadline-s.time>=wait+tripSeconds(s)){cargo[k]=(cargo[k]||0)+o.qty;remain-=o.qty*v.weight}
 }
 for(const [k,n] of Object.entries(s.stock||{}).filter(([k])=>Object.hasOwn(items,k)).sort((a,b)=>marketPrice(s,b[0])/items[b[0]].weight-marketPrice(s,a[0])/items[a[0]].weight)){
  const take=Math.min(n-(cargo[k]||0),Math.floor(remain/items[k].weight));if(take>0){cargo[k]=(cargo[k]||0)+take;remain-=take*items[k].weight}
 }return cargo;
}
function warehouseQuote(s){
 const total=Object.entries(s.stock||{}).reduce((n,[k,qty])=>n+(Object.hasOwn(items,k)?qty*marketPrice(s,k):0),0);
 const tr=s.truck||{},delay=tr.phase==="out"?Math.max(0,tr.left||0)+Math.max(0,tr.total||0):tr.phase==="back"?Math.max(0,tr.left||0):0;
 const cargo=autoFillCargo(s,delay),q=cargoQuote(s,cargo,delay);
 return {total,next:q.value,weight:q.weight,capacity:truckCapacity(s),orderBonus:q.orderBonus,cargo,delay};
}
function reserveOrders(s,ids){const b=ensureBusiness(s);if(b)for(const o of b.orders)if(ids.includes(o.id)&&o.status==="accepted")o.status="inTransit"}
function settleOrders(s,tr){const b=ensureBusiness(s);if(!b)return 0;let earned=0;for(const o of b.orders)if(o.status==="inTransit"&&tr.orderIds?.includes(o.id)){o.status="completed";o.finishedAt=s.time;earned+=orderResearchReward(o)}s.profile.credits+=earned;return earned}
function zoneWater(s,z){return z===s.area?s.water:(s.waterByArea?.[z]??wellCapacity(s))}
function setZoneWater(s,z,value){s.waterByArea=s.waterByArea||{farm:s.water,garden:wellCapacity(s)};s.waterByArea[z]=value;if(z===s.area)s.water=value}
function canPlant(s,x,y,z=s.area){return Number.isFinite(x)&&Number.isFinite(y)&&validZone(s,z)&&!s.grass.some(g=>zoneOf(g)===z&&dist(g,{x:clamp(x,.025,.975),y:clamp(y,.025,.975)})<.04)&&(!businessEnabled(s)||landInfo(s,z).grass<landInfo(s,z).grassCap)}
function addGrass(s,x,y,z){s.grass.push({id:s.nextId++,zone:z,x:clamp(x,.025,.975),y:clamp(y,.025,.975),health:3,age:0})}
function needPlant(s,z){return s.animals.filter(a=>zoneOf(a)===z&&a.hunger<73).sort((a,b)=>a.hunger-b.hunger).find(a=>canPlant(s,a.x,a.y,z)&&!s.grass.some(g=>zoneOf(g)===z&&dist(g,a)<.07))}
function updateWeather(s,b,random){
 if(s.time+1e-8>=b.weather.until){const draw=clamp(random(),0,1),kind=draw<.50?"sun":draw<.82?"rain":"drought";b.weather={kind,until:s.time+95+Math.floor(clamp(random(),0,1)*100),nextRain:s.time+15};emit(s,"weather","天气变化："+weatherRules[kind].name)}
 if(b.weather.kind==="rain"&&s.time+1e-8>=b.weather.nextRain){b.weather.nextRain=s.time+15;for(const z of businessZones)if(validZone(s,z)){const a=needPlant(s,z);if(a)addGrass(s,a.x,a.y,z)}}
}
function autoDisable(s,a,k,z){a.enabled=false;emit(s,"info",automationInfo(s,k,z).name+" 因资金不足暂停",{zone:z})}
function automationTick(s,b){for(const z of businessZones){if(!validZone(s,z))continue;for(const k of Object.keys(automationRules)){const a=b.automation[z][k],r=automationRules[k];if(!a.owned||!a.enabled||s.time+1e-8<a.nextAt)continue;a.nextAt=s.time+r.interval;
 if(k==="dog"){if(s.coins<r.upkeep)autoDisable(s,a,k,z);else s.coins-=r.upkeep;continue}
 if(k==="collector"){
  const ready=z==="garden"?Object.entries(stationRules).map(([k,r])=>[k,s.stations[k].findIndex(v=>v===r.capacity),r]).find(([k,i,r])=>i>=0&&available(s,"animal",k)&&stockWeight(s)+r.yield*items[r.item].weight<=capacity(s)):null;
  if(ready){const [kind,i]=ready,fee=4;if(s.coins<fee){autoDisable(s,a,k,z);continue}if(stationHarvest(s,kind,i,z))s.coins-=fee;continue}
  const d=s.drops.filter(d=>zoneOf(d)===z&&!d.discarded&&replacementPlan(s,d.kind)!==null).sort((a,b)=>s.stockReplace!==false?density(s,b.kind)-density(s,a.kind)||b.age-a.age:b.age-a.age)[0];if(!d)continue;if(s.coins<r.upkeep){autoDisable(s,a,k,z);continue}if(collect(s,d.id,z))s.coins-=r.upkeep;continue}
 if(k==="irrigation"){const animal=needPlant(s,z);if(!animal)continue;const need=weatherInfo(s).waterCost,refillFee=zoneWater(s,z)<need?cfg.wellCost:0;if(s.coins<r.upkeep+refillFee){autoDisable(s,a,k,z);continue}if(refillFee&&!refill(s,z))continue;if(plant(s,animal.x,animal.y,z))s.coins-=r.upkeep}
 }}}
function businessTick(s,dt,random){const b=ensureBusiness(s);if(!b)return;updateWeather(s,b,random);
 for(const o of b.orders)if((o.status==="available"||o.status==="accepted")&&s.time+1e-8>=o.deadline){o.status="expired";o.finishedAt=s.time;emit(s,"order","限时订单已过期："+items[o.item].name)}
 b.orders=b.orders.filter(o=>o.finishedAt===null||s.time-o.finishedAt<70);
 if(s.time+1e-8>=b.nextOrder){nextOrder(s,random);b.nextOrder=s.time+55+Math.floor(clamp(random(),0,1)*30)}
 automationTick(s,b);
}

/* V6 town progression is an endless-save system, not permanent campaign research. */
const townRules={
 market:{name:"集市",description:"在庄园旁修建繁荣交易集市，引入更高价值的商贸订单。",cost:6000,materials:{egg:12,flour:6,cake:4},duration:120,prerequisites:[],benefit:"商品基础成交价提升3%，解锁高级订单。"},
 windmill:{name:"风车",description:"用羊毛布、毛线和乳制品修建庄园风车，为工坊提供稳定动力。",cost:10000,materials:{wool:8,yarn:6,cloth:5,butter:4},duration:180,prerequisites:["market"],benefit:"工坊加工时间缩短5%，不改变动物产出或喂养成本。"},
 bridge:{name:"石桥",description:"横跨河流连接新商路，缩短货车往返时间。",cost:14000,materials:{cheese:5,honeyjar:8,silk:6},duration:220,prerequisites:["market"],benefit:"解锁河湾商路，发车运输时间缩短12%。"},
 research:{name:"研究所",description:"用高级加工品建造庄园研究所，开展长线育种与工艺研究。",cost:19000,materials:{silkcloth:6,honeycake:6,cheese:8},duration:260,prerequisites:["windmill","bridge"],benefit:"解锁三项限级付费强化：育种速度、双份产出、精益加工。"},
 clinic:{name:"兽医诊所",description:"建造庄园兽医诊所，为轻伤动物提供脱战护理。",cost:8500,materials:{egg:8,butter:4,cloth:3},duration:180,prerequisites:["market"],benefit:"脱离入侵接触5秒后，受伤动物每秒恢复3点生命值。"},
 park:{name:"纪念公园",description:"完成庄园核心公共设施，修建纪念公园记录经营成就。",cost:28000,materials:{cake:12,cloth:8,cheese:8,silkcloth:8,honeycake:10},duration:300,prerequisites:["research"],benefit:"解锁经营成就纪念册与持续收集的奖杯；无额外数值膨胀。"}
};
const townResearchRules={
 speed:{name:"高效育种",max:3,cost:[3000,6000,10000],materials:{cocoon:3,honey:3,wool:3},step:.02,description:"每级缩短所有动物产出间隔2%，最高6%，仅此无尽存档。"},
 double:{name:"优质基因",max:3,cost:[3500,7000,11000],materials:{egg:6,silk:3,butter:3},step:.015,description:"每级增加双份产出的独立概率1.5个百分点，最高4.5%，仅此无尽存档。"},
 craft:{name:"精益工艺",max:3,cost:[4000,7500,12000],materials:{silkcloth:2,honeycake:2,cheese:2},step:.02,description:"每级缩短各工厂加工时间2%，最高6%，仅此无尽存档。"}
};
const townEnabled=s=>!!levels[s.level]?.sandbox;
const townBuildingIds=Object.keys(townRules);
function freshTown(){return {version:1,buildings:Object.fromEntries(townBuildingIds.map(id=>[id,{status:"empty",startedAt:null,endsAt:null,completedAt:null}])),research:{speed:0,double:0,craft:0},trophies:{},clinicPriority:"low"}}
function ensureTown(s){if(!townEnabled(s))return null;if(!s.town||s.town.version!==1)s.town=freshTown();return s.town}
function cleanTown(s){if(!townEnabled(s)){s.town=null;return}const old=s.town;if(!old||old.version!==1){s.town=freshTown();return}const t=freshTown(),now=Math.max(0,s.time||0);for(const id of townBuildingIds){const d=old.buildings?.[id],r=townRules[id];if(d?.status==="complete"){t.buildings[id]={status:"complete",startedAt:Number.isFinite(d.startedAt)?Math.max(0,Math.min(now,d.startedAt)):Math.max(0,now-r.duration),endsAt:null,completedAt:Number.isFinite(d.completedAt)?Math.max(0,Math.min(now,d.completedAt)):now};}else if(d?.status==="building"&&Number.isFinite(d.endsAt)){const e=Math.max(0,Math.min(d.endsAt,now+r.duration));t.buildings[id]={status:"building",startedAt:Number.isFinite(d.startedAt)?Math.max(0,Math.min(now,d.startedAt)):Math.max(0,e-r.duration),endsAt:e,completedAt:null}}}
 for(const k of Object.keys(townResearchRules))t.research[k]=clamp(Math.floor(Number(old.research?.[k])||0),0,townResearchRules[k].max);
 for(const id of Object.keys(townTrophyRules))if(Number.isFinite(old.trophies?.[id]))t.trophies[id]=Math.max(0,Math.min(now,old.trophies[id]));t.clinicPriority=["low","value","recent"].includes(old.clinicPriority)?old.clinicPriority:"low";s.town=t}
function townDone(s,id){return ensureTown(s)?.buildings[id]?.status==="complete"}
function townResearchLevel(s,k){return townDone(s,"research")?(ensureTown(s)?.research[k]||0):0}
function townMarketBonus(s){return townDone(s,"market")?.03:0}
function townProductionBonus(s){return townDone(s,"windmill")?.05:0}
function townTripReduction(s){return townDone(s,"bridge")?.12:0}
function townGeneticsSpeed(s){return townResearchLevel(s,"speed")*townResearchRules.speed.step}
function townGeneticsDouble(s){return townResearchLevel(s,"double")*townResearchRules.double.step}
function townCraftReduction(s){return townResearchLevel(s,"craft")*townResearchRules.craft.step}
function townMissing(s,materials){return Object.fromEntries(Object.entries(materials).map(([k,n])=>[k,Math.max(0,n-count(s,k))]).filter(([,n])=>n>0))}
function townActive(s){const b=ensureTown(s)?.buildings;return b?townBuildingIds.find(id=>b[id]?.status==="building")||null:null}
function townBuildInfo(s,id){const enabled=townEnabled(s),r=townRules[id],t=ensureTown(s),b=t?.buildings[id]||{status:"empty",startedAt:null,endsAt:null,completedAt:null};const missing=townMissing(s,r.materials),prerequisitesMet=r.prerequisites.every(dep=>townDone(s,dep)),locked=!enabled||!prerequisitesMet;
 const active=townActive(s),remaining=b.status==="building"?Math.max(0,b.endsAt-s.time):0;
 return {id,name:r.name,description:r.description,benefit:r.benefit,cost:r.cost,materials:{...r.materials},requirements:{...r.materials},prerequisites:[...r.prerequisites],prerequisitesMet,locked,missing,missingCoins:Math.max(0,r.cost-s.coins),status:b.status,remaining,duration:r.duration,progress:b.status==="complete"?1:b.status==="building"?clamp(1-remaining/r.duration,0,1):0,startedAt:b.startedAt,completedAt:b.completedAt,canBuild:enabled&&b.status==="empty"&&!active&&!locked&&s.coins>=r.cost&&!Object.keys(missing).length}}
function townBuild(s,id){const t=ensureTown(s);if(!t||!Object.hasOwn(townRules,id))return false;const info=townBuildInfo(s,id);if(!info.canBuild)return false;
 if(!spend(s,info.cost))return false;for(const [k,n] of Object.entries(info.materials))withdraw(s,k,n);
 t.buildings[id]={status:"building",startedAt:s.time,endsAt:s.time+info.duration,completedAt:null};emit(s,"town",info.name+" 开始建设，预计 "+info.duration+" 秒完成",{building:id,status:"building"});return true}
function townResearchInfo(s,k){const r=townResearchRules[k],unlocked=townDone(s,"research"),lv=townResearchLevel(s,k),done=lv>=r.max,cost=done?null:r.cost[lv];const materials=done?{}:Object.fromEntries(Object.entries(r.materials).map(([key,n])=>[key,n*(lv+1)])),missing=townMissing(s,materials);
 return {kind:k,id:k,name:r.name,description:r.description,level:lv,max:r.max,cost,materials,requirements:{...materials},missing,missingCoins:cost===null?0:Math.max(0,cost-s.coins),unlocked,bonus:lv*r.step,step:r.step,canBuy:unlocked&&!done&&s.coins>=cost&&!Object.keys(missing).length}}
function townResearch(s,k){if(!Object.hasOwn(townResearchRules,k)||!townDone(s,"research"))return false;const t=ensureTown(s),r=townResearchInfo(s,k);if(!r.canBuy||!spend(s,r.cost))return false;for(const [key,n] of Object.entries(r.materials))withdraw(s,key,n);t.research[k]++;emit(s,"town",r.name+" 升级 Lv."+t.research[k],{research:k});return true}
const townTrophyRules={
 founder:{name:"庄园开拓者",description:"建成全部六项小镇公共设施。",target:townBuildingIds.length,progress:s=>townBuildingIds.filter(id=>townDone(s,id)).length},
 harvest:{name:"丰收达人",description:"累计实际送达300件商品。",target:300,progress:s=>Object.values(s.stats.sold||{}).reduce((n,v)=>n+v,0)},
 trader:{name:"金穗商人",description:"累计商品到账50000金币。",target:50000,progress:s=>s.stats.earned||0},
 guardian:{name:"庄园守护者",description:"成功捕获25只野狼或胡蜂。",target:25,progress:s=>s.stats.captured||0},
 fields:{name:"双域开拓",description:"牧场与花园土地均扩建至四级。",target:4,progress:s=>Math.min(landInfo(s,"farm").level,landInfo(s,"garden").level)},
 scientist:{name:"农艺大师",description:"研究所三项进阶研究均达到满级。",target:9,progress:s=>Object.keys(townResearchRules).reduce((n,k)=>n+townResearchLevel(s,k),0)}
};
function townTrophyInfo(s,id){const r=townTrophyRules[id],t=ensureTown(s),progress=Math.max(0,r.progress(s)),earnedAt=t?.trophies[id]??null;return {id,name:r.name,description:r.description,target:r.target,progress,unlocked:earnedAt!==null,earnedAt}}
function townRouteInfo(s){const bridge=townDone(s,"bridge"),base=cfg.truckSeconds/(1+.18*(s.truckSpeed-1));return {kind:bridge?"bridge":"road",name:bridge?"河湾商路":"乡间商路",unlocked:bridge,baseSeconds:base,seconds:tripSeconds(s),reduction:townTripReduction(s)}}
function townInfo(s){const t=ensureTown(s),buildings=townBuildingIds.map(id=>townBuildInfo(s,id));return {enabled:!!t,buildings,activeBuild:townActive(s),completed:buildings.filter(b=>b.status==="complete").length,total:buildings.length,research:Object.keys(townResearchRules).map(k=>townResearchInfo(s,k)),trophies:Object.keys(townTrophyRules).map(id=>townTrophyInfo(s,id)),trophiesUnlocked:townDone(s,"park"),researchUnlocked:townDone(s,"research"),route:townRouteInfo(s),clinic:clinicInfo(s),effects:{marketBonus:townMarketBonus(s),productionBonus:townProductionBonus(s),tripReduction:townTripReduction(s),geneticsSpeed:townGeneticsSpeed(s),geneticsDouble:townGeneticsDouble(s),craftReduction:townCraftReduction(s),clinicHealing:townClinicHealing(s)}}}
function townTick(s){const t=ensureTown(s);if(!t)return;for(const id of townBuildingIds){const b=t.buildings[id];if(b?.status==="building"&&s.time+1e-7>=b.endsAt){b.status="complete";b.completedAt=b.endsAt;b.endsAt=null;emit(s,"town",townRules[id].name+" 建设完成！"+townRules[id].benefit,{building:id,status:"complete"})}}
 if(townDone(s,"park"))for(const [id,r] of Object.entries(townTrophyRules))if(t.trophies[id]===undefined&&r.progress(s)>=r.target){t.trophies[id]=s.time;emit(s,"trophy","获得纪念奖杯："+r.name,{trophy:id})}}

// Endless lifetime statistics. Legacy saves can only start from known surviving animals.
const countStat=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function countsOf(raw,keys){return Object.fromEntries(keys.map(k=>[k,countStat(raw?.[k])]))}
const sumStats=o=>Object.values(o||{}).reduce((sum,n)=>sum+countStat(n),0);
function cleanJourney(raw,legacy=false,alive={}){
 const keys=Object.keys(animals),valid=raw?.version===1;
 return {version:1,legacy:valid?raw.legacy===true:legacy,raised:countsOf(valid?raw.raised:alive,keys),invaderLosses:countsOf(valid?raw.invaderLosses:null,keys),hungerLosses:countsOf(valid?raw.hungerLosses:null,keys),attackers:countsOf(valid?raw.attackers:null,["wolf","hornet"]),departures:countStat(valid?raw.departures:0),deliveries:countStat(valid?raw.deliveries:0)}
}
function livingAnimals(s){const a={};for(const v of s.animals||[])if(Object.hasOwn(animals,v.kind))a[v.kind]=(a[v.kind]||0)+1;return countsOf(a,Object.keys(animals))}
function journey(s){if(s.level!==sandboxIndex)return null;if(s.stats.summaryV14?.version!==1)s.stats.summaryV14=cleanJourney(null,true,livingAnimals(s));return s.stats.summaryV14}
function normalizeEndingSummary(raw){
 if(raw?.version!==1)return null;
 const j=cleanJourney(raw.journey,true),keys=Object.keys(animals),itemKeys=Object.keys(items);
 return {version:1,journey:j,living:countsOf(raw.living,keys),collected:countsOf(raw.collected,itemKeys),sold:countsOf(raw.sold,itemKeys),lost:countStat(raw.lost),earned:countStat(raw.earned),captured:countStat(raw.captured),day:Math.max(1,countStat(raw.day)),seconds:countStat(raw.seconds)}
}
function endlessSummary(s){if(s?.level!==sandboxIndex)return null;return normalizeEndingSummary({version:1,journey:journey(s),living:livingAnimals(s),collected:s.stats.collected,sold:s.stats.sold,lost:s.stats.lost,earned:s.stats.earned,captured:s.stats.captured,day:clockInfo(s).day,seconds:Math.floor(s.time||0)})}

function newGame(level=0,random=Math.random,profile=null){
 level=clamp(Math.floor(level),0,levels.length-1);const L=levels[level];
 const state={version:VERSION,stockReplace:true,rewardClaimed:false,balanceRevision:7,invasionPacing:1,level,stations:newStations(),profile:normalizeProfile(profile),area:((level>=6&&level<=10)||Object.keys(L.animals).every(k=>zoneForAnimal(k)==="garden"))?"garden":"farm",waterByArea:{farm:cfg.waterUses,garden:cfg.waterUses},coins:L.coins,water:cfg.waterUses,wellLevel:1,warehouseLevel:1,truckLevel:1,truckSpeed:1,
 time:0,dayClock:0,nextWolf:L.sandbox?300:L.wolfEvery||null,nextHornet:L.sandbox?450:L.wolfEvery?L.wolfEvery+18:null,animals:[],grass:[],drops:[],wolves:[],factory:{},stock:{},stats:{collected:{},sold:{},captured:0,capturedByKind:{wolf:0,hornet:0},earned:0,lost:0,...(L.sandbox?{summaryV14:cleanJourney(null,false)}:{})},
 truck:{phase:"idle",left:0,total:0,cargo:{},value:0},complete:false,paused:false,nextId:1,events:[]};
 for(const k of Object.keys(factories))state.factory[k]={level:0,left:0,total:0,pending:0};
 for(const [kind,count] of Object.entries(L.animals))if(!L.sandbox||available(state,"animal",kind))for(let i=0;i<count;i++)spawnAnimal(state,kind,random);
 state.business=businessEnabled(state)?freshBusiness(state.time):null;state.town=townEnabled(state)?freshTown():null;state.invasionGuard=L.sandbox?freshInvasionGuard():null;applyCampaignGold(state,state.profile);
 return state;
}
function emit(s,kind,message,data={}){s.events.push({kind,message,at:s.time,...data});if(s.events.length>40)s.events.shift()}
function spend(s,n){if(s.coins<n){emit(s,"reject","金币不足");return false} s.coins-=n;return true;}
function deposit(s,k,n){s.stock[k]=(s.stock[k]||0)+n;}
function withdraw(s,k,n){if((s.stock[k]||0)<n)return false;s.stock[k]-=n;if(!s.stock[k])delete s.stock[k];return true}
function count(s,k){return s.stock[k]||0}
function discardStock(s,k,n){if(!Object.hasOwn(items,k)||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(s.stock[k])||s.stock[k]<n){emit(s,"reject","请选择有效的库存数量");return false}withdraw(s,k,n);ejectStack(s,k,n);emit(s,"discard","已放出 "+n+" 个"+items[k].name+"，释放 "+n*items[k].weight+" 格，50秒后消失",{item:k,qty:n,space:n*items[k].weight});return true}function dropLife(d){return d.discarded===true?50:cfg.dropLife}
function dropQuantity(d){return d.discarded&&Number.isSafeInteger(d.qty)&&d.qty>0?d.qty:1}
function density(s,k){return marketPrice(s,k)/items[k].weight}
function replacementPlan(s,k,units=1){if(!Object.hasOwn(items,k)||!Number.isSafeInteger(units)||units<1)return null;let need=stockWeight(s)+items[k].weight*units-capacity(s);if(need<=0)return [];if(s.stockReplace===false||items[k].weight*units>capacity(s))return null;const incoming=density(s,k);let lost=0,plan=[];const candidates=Object.keys(s.stock).filter(x=>Object.hasOwn(items,x)&&x!==k&&s.stock[x]>0&&density(s,x)<incoming).sort((a,b)=>density(s,a)-density(s,b)||marketPrice(s,a)-marketPrice(s,b)||a.localeCompare(b));for(const x of candidates){const take=Math.min(s.stock[x],Math.ceil(need/items[x].weight));if(take<=0)continue;plan.push({kind:x,qty:take});need-=take*items[x].weight;lost+=take*marketPrice(s,x);if(need<=0)break}return need<=0&&lost<marketPrice(s,k)*units?plan:null}
function ejectStack(s,k,n,z=s.area,p=null){const pos=p||{x:.32+Math.random()*.36,y:.68+Math.random()*.12};s.drops.push({id:s.nextId++,kind:k,zone:z,x:clamp(pos.x,.06,.94),y:clamp(pos.y,.07,.93),age:0,discarded:true,qty:n})}
function takeDrop(s,d,z=s.area){if(!d||zoneOf(d)!==z||!Object.hasOwn(items,d.kind))return {count:0,swapped:0};let n=dropQuantity(d),plan=[];if(d.discarded){n=Math.min(n,Math.max(0,Math.floor((capacity(s)-stockWeight(s))/items[d.kind].weight)));if(!n)return {count:0,swapped:0}}else{plan=replacementPlan(s,d.kind,n);if(plan===null)return {count:0,swapped:0}}let swapped=0;for(const [i,p] of plan.entries()){withdraw(s,p.kind,p.qty);swapped+=p.qty;ejectStack(s,p.kind,p.qty,z,{x:d.x+.07*Math.cos(2.1*i+.8),y:d.y+.08*Math.sin(2.1*i+.8)})}deposit(s,d.kind,n);if(!d.discarded)s.stats.collected[d.kind]=(s.stats.collected[d.kind]||0)+n;if(n===dropQuantity(d))s.drops=s.drops.filter(x=>x.id!==d.id);else d.qty-=n;return {count:n,swapped}}
function stockWeight(s){return Object.entries(s.stock).reduce((n,[k,v])=>n+(items[k]?.weight||0)*v,0)}
function capacity(s){const n=s.warehouseLevel-1;return cfg.warehouseBase+24*n+4*n*n}
function truckCapacity(s){return cfg.truckBase+8*(s.truckLevel-1)}
function wellCapacity(s){return cfg.waterUses+2*(s.wellLevel-1)}
function migrate(s){if(s.stats&&s.level===sandboxIndex)s.stats.summaryV14=cleanJourney(s.stats.summaryV14,true,livingAnimals(s));s.stockReplace=s.stockReplace!==false;for(const d of s.drops||[]){if(d.discarded===true){d.qty=dropQuantity(d);d.age=Math.max(0,Number(d.age)||0)}}if(s.rewardClaimed===undefined)s.rewardClaimed=!!s.complete;for(const w of s.wolves||[]){w.campaignKills=Math.max(0,Math.min(1,Number(w.campaignKills)||0));normalizeTrap(w);}if(s.balanceRevision!==7){if(s.balanceRevision<5||s.balanceRevision===undefined){if(s.level===6)s.level=sandboxIndex;}if(s.balanceRevision!==4&&s.balanceRevision!==5&&s.balanceRevision!==6){const oldCap=s.balanceRevision===3?20+10*(s.wellLevel-1):6+3*(s.wellLevel-1);s.wellLevel=Math.min(s.wellLevel,upgradeRules.wellLevel.max);s.water=Math.max(0,Math.min(wellCapacity(s),Math.round(s.water/oldCap*wellCapacity(s))));for(const b of Object.values(s.factory))b.level=Math.min(b.level,cfg.factoryMax);}s.balanceRevision=7;s.profile=normalizeProfile(s.profile||{unlocked:s.level===sandboxIndex?5:s.level});for(const a of s.animals){if(a.kind!=="chicken")delete a.nextProduce;} }s.dayClock=Number.isFinite(s.dayClock)&&s.dayClock>=0?s.dayClock:Math.max(0,s.time||0);s.stations=s.stations||newStations();for(const k of Object.keys(stationRules))if(!Array.isArray(s.stations[k])||!s.stations[k].length)s.stations[k]=[0];s.area=s.area||"farm";s.waterByArea=s.waterByArea||{farm:s.water,garden:wellCapacity(s)};s.nextHornet=s.nextHornet??(levels[s.level].wolfEvery?s.time+levels[s.level].wolfEvery+18:null);s.stats.capturedByKind=s.stats.capturedByKind||{wolf:s.stats.captured||0,hornet:0};for(const a of s.animals)a.zone=zoneForAnimal(a.kind);for(const g of s.grass)g.zone=zoneOf(g);for(const d of s.drops)d.zone=d.zone||zoneForItem(d.kind);for(const w of s.wolves){w.zone=zoneOf(w);w.guardChecked=w.guardChecked===true}for(const k of Object.keys(factories))if(!s.factory[k])s.factory[k]={level:0,left:0,total:0,pending:0};s.profile=normalizeProfile(s.profile);cleanBusiness(s);cleanTown(s);cleanInvasionGuard(s);migrateInvasionPacing(s);cleanAnimalHealth(s);applyCampaignGold(s,s.profile);return s}
function randPoint(random){return {x:.12+random()*.76,y:.14+random()*.72}}
function productionInterval(s,kind,random){const base=animals[kind].interval;return base*(1-.03*(s.profile?.animals[kind]?.speed||0))*(1-townGeneticsSpeed(s))*(.85+.30*clamp(random(),0,1))}
/* Endless animal health and out-of-combat veterinary healing. */
const animalHealthRules={chicken:{killSeconds:5},sheep:{killSeconds:8},bee:{killSeconds:10},silkworm:{killSeconds:13},cow:{killSeconds:15}};for(const rule of Object.values(animalHealthRules)){rule.maxHealth=100;rule.damagePerSecond=rule.maxHealth/rule.killSeconds}
const CLINIC_HEAL_RATE=3,CLINIC_RECOVERY_DELAY=5,INVADER_CONTACT_RADIUS=.065;
function normalizeAnimalHealth(s,a){a.health=Number.isFinite(a.health)?clamp(a.health,0,100):100;a.lastDamageAt=Number.isFinite(a.lastDamageAt)?clamp(a.lastDamageAt,0,s.time||0):null;return a}
function cleanAnimalHealth(s){for(const a of s.animals){normalizeAnimalHealth(s,a);if(a.health<=0)a.health=1}}
function townClinicHealing(s){return townDone(s,"clinic")?CLINIC_HEAL_RATE:0}
const CLINIC_PRIORITIES=["low","value","recent"];
function clinicPatient(s){if(!townClinicHealing(s))return null;const p=ensureTown(s).clinicPriority||"low";const eligible=s.animals.filter(a=>Number.isFinite(a.health)&&a.health>0&&a.health<100&&(!Number.isFinite(a.lastDamageAt)||s.time-a.lastDamageAt+1e-8>=CLINIC_RECOVERY_DELAY)&&!s.wolves.some(w=>!w.retreat&&zoneOf(w)===zoneOf(a)&&dist(w,a)<INVADER_CONTACT_RADIUS));
 const recent=a=>Number.isFinite(a.lastDamageAt)?a.lastDamageAt:-1,cost=a=>animals[a.kind]?.cost||0;
 eligible.sort((a,b)=>(p==="value"?cost(b)-cost(a):p==="recent"?recent(b)-recent(a):0)||a.health-b.health||a.id-b.id);return eligible[0]||null}
function clinicInfo(s){const t=ensureTown(s),rate=townClinicHealing(s),a=rate?clinicPatient(s):null;return {priority:t?.clinicPriority||"low",rate,patient:a?{kind:a.kind,id:a.id,health:a.health,zone:zoneOf(a)}:null}}
function setClinicPriority(s,p){if(!townDone(s,"clinic")||!CLINIC_PRIORITIES.includes(p))return false;ensureTown(s).clinicPriority=p;return true}
function healClinic(s,dt){const a=clinicPatient(s);if(a)a.health=Math.min(100,a.health+CLINIC_HEAL_RATE*dt)}
function applyContactDamage(s,target,dt,options){normalizeAnimalHealth(s,target);if(dt<=0)return false;const scale=Number.isFinite(options.attackScale)?clamp(options.attackScale,.3,1):1,duration=animalHealthRules[target.kind]?.killSeconds||5;target.health=Math.max(0,target.health-dt*(animalHealthRules[target.kind]?.damagePerSecond||100/duration)*scale);target.lastDamageAt=s.time;return target.health<=1e-7}

function spawnAnimal(s,kind,random){const j=journey(s);if(j)j.raised[kind]=(j.raised[kind]||0)+1;let p=randPoint(random);s.animals.push({id:s.nextId++,kind,zone:zoneForAnimal(kind),...p,hunger:82,health:100,lastDamageAt:null,produce:0,nextProduce:productionInterval(s,kind,random),target:randPoint(random),direction:1});}
/* Endless-only invasion loss cap and hidden, per-zone recovery window. */
const invasionZones=["farm","garden"];
const INVADER_LIFE=24,RECOVERY_BASE=90,RECOVERY_RATE=.10,RECOVERY_MAX=330;
function freshInvasionGuard(){return {version:1,farm:{protectedUntil:0,wave:null,unseenLosses:0,unseenLossKinds:{}},garden:{protectedUntil:0,wave:null,unseenLosses:0,unseenLossKinds:{}}}}
function invasionGuard(s){if(!levels[s.level]?.sandbox)return null;if(!s.invasionGuard||s.invasionGuard.version!==1)s.invasionGuard=freshInvasionGuard();return s.invasionGuard}
function invasionActive(s,z){return s.wolves.filter(w=>zoneOf(w)===z&&!w.retreat&&(Number(w.age)||0)<INVADER_LIFE-1e-7)}
function invasionLimit(s,z){return s.animals.filter(a=>zoneOf(a)===z).length<=8?1:2}
function invasionWave(s,z){const g=invasionGuard(s)?.[z];if(!g)return null;if(!invasionActive(s,z).length){g.wave=null;return null}if(!g.wave)g.wave={maxLosses:invasionLimit(s,z),losses:0,lossCoins:0};return g.wave}
function invasionScheduleKey(z){return z==="garden"?"nextHornet":"nextWolf"}
function syncInvasionSchedule(s,z){const g=invasionGuard(s);if(!g)return;for(const area of z?[z]:invasionZones){const p=g[area].protectedUntil,k=invasionScheduleKey(area);if(Number.isFinite(s[k])&&p>s.time&&s[k]<p)s[k]=p}}
function invasionCanSpawn(s,z){const g=invasionGuard(s)?.[z];return !g||g.protectedUntil<=s.time+1e-8&&!invasionActive(s,z).length}
function invasionStart(s,z){const g=invasionGuard(s)?.[z];if(g)g.wave={maxLosses:invasionLimit(s,z),losses:0,lossCoins:0}}
function invasionRetreat(s,z){for(const w of s.wolves)if(zoneOf(w)===z)w.retreat=true}
function invasionLoss(s,w,target){const z=zoneOf(w),g=invasionGuard(s)?.[z];if(!g)return null;const wave=g.wave||invasionWave(s,z);if(!wave)return {allowed:false,retreated:false};
 if(wave.losses>=wave.maxLosses){invasionRetreat(s,z);return {allowed:false,retreated:true}}
 wave.losses++;wave.lossCoins+=animals[target.kind]?.cost||0;if((g.unseenLosses||0)<9999){g.unseenLosses=(g.unseenLosses||0)+1;g.unseenLossKinds=g.unseenLossKinds||{};g.unseenLossKinds[target.kind]=(g.unseenLossKinds[target.kind]||0)+1;}
 const recovery=Math.min(RECOVERY_MAX,RECOVERY_BASE+RECOVERY_RATE*wave.lossCoins);g.protectedUntil=Math.max(g.protectedUntil,s.time+recovery);syncInvasionSchedule(s,z);
 const retreated=wave.losses>=wave.maxLosses;if(retreated)invasionRetreat(s,z);return {allowed:true,retreated}
}
function refreshInvasionWaves(s){const g=invasionGuard(s);if(g)for(const z of invasionZones)if(!invasionActive(s,z).length)g[z].wave=null}
function cleanInvasionGuard(s){if(!levels[s.level]?.sandbox){s.invasionGuard=null;return}const old=s.invasionGuard,now=Number(s.time)||0,g=freshInvasionGuard();if(old?.version===1){for(const z of invasionZones){const d=old[z];g[z].unseenLosses=clamp(Math.floor(Number(d?.unseenLosses)||0),0,9999);let unidentified=g[z].unseenLosses;for(const k of Object.keys(animals))if(zoneForAnimal(k)===z){const n=Math.min(unidentified,Math.max(0,Math.floor(Number(d?.unseenLossKinds?.[k])||0)));if(n){g[z].unseenLossKinds[k]=n;unidentified-=n}}if(Number.isFinite(d?.protectedUntil))g[z].protectedUntil=Math.max(0,Math.min(now+RECOVERY_MAX,d.protectedUntil));if(d?.wave&&invasionActive(s,z).length){const cap=clamp(Math.floor(Number(d.wave.maxLosses)||1),1,2),losses=clamp(Math.floor(Number(d.wave.losses)||0),0,cap);g[z].wave={maxLosses:cap,losses,lossCoins:Math.max(0,Number(d.wave.lossCoins)||0)};if(losses>=cap)invasionRetreat(s,z)}}}s.invasionGuard=g;s.wolves=s.wolves.filter(w=>!w.retreat&&(Number(w.age)||0)<INVADER_LIFE-1e-7);for(const z of invasionZones)invasionWave(s,z);syncInvasionSchedule(s)}
const RELAXED_INVASION_MIN=300,RELAXED_INVASION_MAX=420,RELAXED_ZONE_GAP=120;
function migrateInvasionPacing(s){if(!levels[s.level]?.sandbox||s.invasionPacing===1)return;const now=s.time||0;for(const [zone,delay] of [["farm",180],["garden",300]]){const k=invasionScheduleKey(zone);if(Number.isFinite(s[k]))s[k]=Math.max(s[k],now+delay)}s.invasionPacing=1}
function relaxedInvasionDelay(random){return RELAXED_INVASION_MIN+Math.floor(clamp(random(),0,.999999)*(RELAXED_INVASION_MAX-RELAXED_INVASION_MIN+1))}
function scheduledInvasion(s,z,random){const k=invasionScheduleKey(z);if(!Number.isFinite(s[k])||s.time+1e-8<s[k])return;const g=invasionGuard(s)?.[z];
 if(g){if(g.protectedUntil>s.time+1e-8){s[k]=g.protectedUntil;return}const active=invasionActive(s,z);if(active.length){s[k]=s.time+Math.max(.2,...active.map(w=>INVADER_LIFE-(Number(w.age)||0)));return}}
 const spawned=s.animals.some(a=>zoneOf(a)===z)&&spawnWolf(s,random,z);
 if(g){s[k]=Math.max(s.time,s[k])+relaxedInvasionDelay(random);if(spawned){const other=invasionScheduleKey(z==="farm"?"garden":"farm");if(Number.isFinite(s[other]))s[other]=Math.max(s[other],s.time+RELAXED_ZONE_GAP)}}else s[k]+=levels[s.level].wolfEvery;
}

function spawnWolf(s,random,zone=s.area||"farm"){if(!invasionZones.includes(zone)||!invasionCanSpawn(s,zone))return false;let p=randPoint(random);const kind=zone==="garden"?"hornet":"wolf";s.wolves.push({id:s.nextId++,kind,zone,x:random()<.5?.025:.975,y:p.y,age:0,bite:0});invasionStart(s,zone);emit(s,"danger",zone==="garden"?"花园来袭：胡蜂！用捕虫网保护动物。":"农场来袭：野狼！选择笼子，点击狼所在位置。",{zone});return true}
function placeDrop(s,kind,p,zone=zoneForItem(kind)){s.drops.push({id:s.nextId++,kind,zone,x:clamp(p.x,.04,.96),y:clamp(p.y,.05,.95),age:0})}
function move(entity,target,dt,speed){const dx=target.x-entity.x,dy=target.y-entity.y,d=Math.hypot(dx,dy);if(d<.0001)return;const m=Math.min(d,dt*speed);entity.x+=dx/d*m;entity.y+=dy/d*m;if(dx!==0)entity.direction=dx>0?1:-1}
function evaluate(s){const L=levels[s.level];if(!L.sandbox&&!s.complete&&L.goals.every(g=>progress(s,g)>=g[2])){s.complete=true;emit(s,"win","关卡完成！",{stars:s.time<=L.target?3:s.time<=L.target*1.5?2:1})}}
function progress(s,g){if(g[0]==="capture")return s.stats.capturedByKind?.[g[1]]??(g[1]==="wolf"?s.stats.captured:0);if(g[0]==="collect")return s.stats.collected[g[1]]||0;if(g[0]==="sold")return s.stats.sold[g[1]]||0;return 0}
function refill(s,z=s.area){if(!validZone(s,z))return false;if(zoneWater(s,z)>=wellCapacity(s)){emit(s,"info","水井已经满了");return false;}if(!spend(s,cfg.wellCost))return false;setZoneWater(s,z,wellCapacity(s));emit(s,"info","打水成功，获得 "+zoneWater(s,z)+" 次浇水",{zone:z});return true}
function plant(s,x,y,z=s.area){const cost=weatherInfo(s).waterCost;if(zoneWater(s,z)<cost){emit(s,"reject","水量不足，需要 "+cost+" 次水");return false}if(!canPlant(s,x,y,z)){emit(s,"info","这里已有草，或地块容量已满");return false}setZoneWater(s,z,zoneWater(s,z)-cost);addGrass(s,x,y,z);return true}
function buy(s,kind,random){const a=animals[kind];if(!a||(businessEnabled(s)?landInfo(s,s.area).animals>=landInfo(s,s.area).animalCap:s.animals.length>=30)||!available(s,"animal",kind)||zoneForAnimal(kind)!==s.area)return false;if(!spend(s,a.cost))return false;spawnAnimal(s,kind,random);emit(s,"buy","购入 "+a.name);return true}
function collectTargets(s,a){const x=Number(a.x),y=Number(a.y),rx=Math.min(cfg.collectRadius,Number(a.rx)),ry=Math.min(cfg.collectRadius,Number(a.ry));if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1||!(rx>0)||!(ry>0))return [];return s.drops.filter(d=>zoneOf(d)===s.area&&items[d.kind]&&((d.x-x)/rx)**2+((d.y-y)/ry)**2<=1+1e-9).sort((a,b)=>((a.x-x)/rx)**2+((a.y-y)/ry)**2-((b.x-x)/rx)**2-((b.y-y)/ry)**2||a.id-b.id)}
function collectArea(s,a){const targets=collectTargets(s,a);if(!targets.length)return false;if(s.stockReplace!==false)targets.sort((a,b)=>Number(a.discarded===true)-Number(b.discarded===true)||density(s,b.kind)-density(s,a.kind));let count=0,blocked=0,swapped=0;for(const d of targets){const original=dropQuantity(d),r=takeDrop(s,d,s.area);count+=r.count;swapped+=r.swapped;blocked+=original-r.count}if(count){emit(s,"collect","收获 "+count+" 件产物"+(swapped?" · 换出 "+swapped+" 件低价值物品（50秒内可回收）":"")+(blocked?" · 仓库空间不足，剩余 "+blocked+" 件保留在场地":""),{zone:s.area,count,blocked,swapped});evaluate(s)}else emit(s,"reject","仓库满了，没有可替换的低价值物品",{zone:s.area,blocked});return count>0}
function collect(s,id,z=s.area){const d=s.drops.find(d=>d.id===id);if(!d||zoneOf(d)!==z)return false;const r=takeDrop(s,d,z);if(!r.count){emit(s,"reject","仓库满了，没有可替换的低价值物品");return false}emit(s,"collect","获得 "+r.count+" 个"+items[d.kind].name+(r.swapped?" · 换出 "+r.swapped+" 件低价值物品（50秒内可回收）":""),{zone:z,count:r.count,swapped:r.swapped});evaluate(s);return true}function build(s,k){const f=factories[k],b=s.factory[k];if(!f||!b||!available(s,"factory",k)||zoneForFactory(k)!==s.area||b.level>=cfg.factoryMax||b.left>0)return false;const cost=factoryCost(s,k);if(!spend(s,cost))return false;b.level++;emit(s,"build",f.name+" Lv."+b.level,{factory:k,zone:zoneForFactory(k)});return true}
function process(s,k){const f=factories[k],b=s.factory[k];if(!f||!b||!available(s,"factory",k)||zoneForFactory(k)!==s.area||b.level<1||b.left>0)return false;const req=factoryInputs(k),batch=factoryReadyBatch(s,k);if(batch<=0){emit(s,"reject","每份需 "+Object.entries(req).map(([item,n])=>n+" "+items[item].name).join(" + "));return false}for(const [item,n] of Object.entries(req))withdraw(s,item,n*batch);b.pending=batch;b.total=b.left=factorySeconds(s,k);emit(s,"process",f.name+" 开工",{factory:k,zone:zoneForFactory(k),batch});return true}
function woodCaptureChance(w){const failures=clamp(Math.floor(Number(w?.woodFailures)||0),0,7);return failures>=7?1:(Math.round(cfg.woodChance*100)+7*failures)/100}
function normalizeTrap(w){w.woodFailures=clamp(Math.floor(Number(w.woodFailures)||0),0,7);w.trapLeft=clamp(Number(w.trapLeft)||0,0,.5);w.escapeLeft=clamp(Number(w.escapeLeft)||0,0,.4)}
function catchWolf(s,type,x,y,random){if(!["wood","iron"].includes(type))return false;const iron=type==="iron",cost=iron?cfg.ironCost:cfg.woodCost,r=iron?cfg.ironRadius:cfg.woodRadius;const all=s.wolves.filter(w=>zoneOf(w)===s.area&&dist(w,{x,y})<=r),matches=all.filter(w=>iron||!(w.trapLeft>1e-7));if(!iron&&all.length&&!matches.length){emit(s,"info","木制工具仍在困住目标，稍候再捕捉。");return false}if(!spend(s,cost))return false;let captured=0,held=0;
 for(const w of matches){normalizeTrap(w);const chance=woodCaptureChance(w);if(iron||chance>=1||random()<chance){s.wolves=s.wolves.filter(t=>t.id!==w.id);placeDrop(s,w.kind,w,w.zone);s.stats.captured++;s.stats.capturedByKind[w.kind]=(s.stats.capturedByKind[w.kind]||0)+1;captured++}else{w.woodFailures=Math.min(7,w.woodFailures+1);w.trapLeft=.5;w.escapeLeft=0;held++}}
 if(held)emit(s,"trap-hold",(s.area==="garden"?"胡蜂":"野狼")+"被暂时困住，正在挣扎！",{zone:s.area,held,matched:matches.length,type,x,y,r});
 if(captured)emit(s,"capture","成功捕获 "+captured+" 只"+(s.area==="garden"?"胡蜂！":"狼！"),{zone:s.area,x,y,r,type,captured,matched:matches.length,broken:false});
 else if(!held)emit(s,"miss","未框住入侵者，请瞄准后再试！",{zone:s.area,x,y,r,type,captured:0,matched:0,broken:false});
 evaluate(s);return true}function ship(s,cargo){if(s.truck.phase!=="idle"){emit(s,"reject","货车尚未返回");return false}const quote=cargoQuote(s,cargo);if(!quote.valid){if(!quote.weight)emit(s,"reject","请选择至少一件商品");else if(quote.weight>truckCapacity(s))emit(s,"reject","货车超载");return false}for(const [k,n] of Object.entries(quote.cargo))withdraw(s,k,n);reserveOrders(s,quote.matchedOrderIds);const j=journey(s);if(j)j.departures++;s.truck={phase:"out",left:tripSeconds(s),total:tripSeconds(s),cargo:quote.cargo,value:quote.value,baseValue:quote.baseValue,orderBonus:quote.orderBonus,orderIds:quote.matchedOrderIds,prices:quote.prices};emit(s,"ship","货车已出发，送达后结算 "+quote.value+" 金币");return true}
function upgrade(s,k){if(!upgradeRules[k]||s[k]>=upgradeRules[k].max)return false;if((k==="truckLevel"||k==="truckSpeed")&&s.truck.phase!=="idle"){emit(s,"reject","等货车返回后升级");return false}const cost=upgradeCost(s,k);if(!spend(s,cost))return false;s[k]++;emit(s,"upgrade","升级完成");return true}
const DAY_SECONDS=720,NIGHT_SECONDS=360,SKIP_WORK_SECONDS=48,SKIP_REAL_SECONDS=3;
function isNight(s){return !!levels[s.level].sandbox&&(s.dayClock||0)%DAY_SECONDS>=NIGHT_SECONDS}
function clockInfo(s){const phase=((s.dayClock||0)%DAY_SECONDS+DAY_SECONDS)%DAY_SECONDS,minutes=(360+Math.floor(phase*2+1e-7))%1440;return {day:Math.floor((s.dayClock||0)/DAY_SECONDS)+1,night:phase>=NIGHT_SECONDS,hour:Math.floor(minutes/60),minute:minutes%60,phase}}
function beginNightSkip(s){if(!isNight(s)||s.paused||s.complete)return null;const remaining=DAY_SECONDS-(s.dayClock%DAY_SECONDS);return {elapsed:0,duration:SKIP_REAL_SECONDS,workTotal:remaining*SKIP_WORK_SECONDS/NIGHT_SECONDS,workDone:0,target:s.dayClock+remaining,done:false}}
function advanceNightSkip(s,plan,realSeconds,random=Math.random){if(!plan||plan.done)return {done:true,interrupted:false,progress:1};const existing=s.wolves[0];if(existing){plan.done=true;return {done:true,interrupted:true,zone:zoneOf(existing),kind:existing.kind,progress:plan.elapsed/plan.duration}}
 const step=Math.min(Math.max(0,realSeconds),plan.duration-plan.elapsed),work=plan.workTotal*step/plan.duration;
 const result=update(s,work,random,{clockRate:NIGHT_SECONDS/SKIP_WORK_SECONDS,forceNight:true,stopOnInvasion:true});plan.workDone+=result.advanced;plan.elapsed+=work?step*result.advanced/work:step;
 if(result.invader){plan.done=true;s.dayClock=Math.min(s.dayClock,plan.target-1e-6);return {done:true,interrupted:true,zone:zoneOf(result.invader),kind:result.invader.kind,progress:plan.elapsed/plan.duration}}
 if(plan.elapsed>=plan.duration-1e-7){plan.done=true;s.dayClock=plan.target;return {done:true,interrupted:false,progress:1}}return {done:false,interrupted:false,progress:plan.elapsed/plan.duration}}
function update(s,seconds,random=Math.random,options={}){const out={advanced:0,invader:null};if(s.paused||s.complete)return out;if(!Number.isFinite(s.dayClock))s.dayClock=Math.max(0,s.time||0);let remaining=Math.min(Math.max(0,seconds),120);const clockRate=options.clockRate??1;while(remaining>1e-8&&!s.complete){syncInvasionSchedule(s);const night=!!options.forceNight||isNight(s);let dt=Math.min(.20,remaining);if(options.stopOnInvasion){for(const event of [s.nextWolf,s.nextHornet])if(Number.isFinite(event)&&event>s.time+1e-8)dt=Math.min(dt,event-s.time);}if(levels[s.level].sandbox&&!options.forceNight&&clockRate>0){const phase=s.dayClock%DAY_SECONDS,toBoundary=(phase<NIGHT_SECONDS?NIGHT_SECONDS:DAY_SECONDS)-phase;if(toBoundary>1e-8)dt=Math.min(dt,toBoundary/clockRate);}remaining-=dt;s.time+=dt;out.advanced+=dt;if(levels[s.level].sandbox)s.dayClock+=dt*clockRate;const movement=night?.9:1,produceRate=night?1/1.10:1;const beforeWolves=s.wolves.length;
 scheduledInvasion(s,"farm",random);scheduledInvasion(s,"garden",random);if(s.wolves.length>beforeWolves)out.invader=s.wolves[beforeWolves];
 townTick(s);businessTick(s,dt,random);const weather=weatherInfo(s).kind;for(const g of s.grass){g.age+=dt*(weather==="drought"?1.25:weather==="rain"?.55:1);if(weather==="rain")g.health=Math.min(3,g.health+dt*.025)}s.grass=s.grass.filter(g=>g.health>0&&g.age<cfg.grassLife);
 for(const a of s.animals){const t=animals[a.kind];a.hunger-=dt*t.hungerRate*movement;const station=stationRules[a.kind];if(station&&a.carrying>0&&a.hunger>=24){move(a,station.position,dt,t.speed*1.75*movement);if(dist(a,station.position)<.035)deliverStation(s,a);continue}const nearest=s.grass.filter(g=>zoneOf(g)===zoneOf(a)).reduce((b,g)=>!b||dist(a,g)<dist(a,b)?g:b,null);if(nearest&&a.hunger<94){move(a,nearest,dt,t.speed*1.8*movement);if(dist(a,nearest)<.033){a.hunger=Math.min(100,a.hunger+dt*34);nearest.health-=dt*.85}}else{move(a,a.target,dt,t.speed*movement);if(dist(a,a.target)<.025)a.target=randPoint(random)}
 if(a.hunger>15&&!a.carrying){if(!Number.isFinite(a.nextProduce)||a.nextProduce<=0)a.nextProduce=productionInterval(s,a.kind,random);a.produce+=dt*produceRate;if(a.produce>=a.nextProduce){a.produce-=a.nextProduce;const twinChance=.02*(s.profile?.animals[a.kind]?.double||0)+townGeneticsDouble(s);const twin=twinChance>0&&random()<twinChance;if(station){a.carrying=twin?2:1}else{placeDrop(s,t.product,{x:a.x+.045*(random()-.5),y:a.y+.045*(random()-.5)});if(twin)placeDrop(s,t.product,{x:a.x+.065,y:a.y+.045})}if(twin)emit(s,"bonus",t.name+" 触发双份产出！");a.nextProduce=productionInterval(s,a.kind,random)}}}
 const starved=s.animals.filter(a=>a.hunger<=0);if(starved.length){s.stats.lost+=starved.length;const j=journey(s);if(j)for(const a of starved)j.hungerLosses[a.kind]=(j.hungerLosses[a.kind]||0)+1;s.animals=s.animals.filter(a=>a.hunger>0);emit(s,"danger",starved.length+" 只动物因为饥饿离开了农场")}
 for(const w of s.wolves){const endless=!!invasionGuard(s),ageBefore=Number(w.age)||0;if(endless&&(w.retreat||ageBefore>=INVADER_LIFE-1e-7))continue;if(endless)invasionWave(s,zoneOf(w));let step=dt;w.escapeLeft=Math.max(0,(Number(w.escapeLeft)||0)-dt);if(w.trapLeft>1e-7){const held=Math.min(dt,w.trapLeft);w.trapLeft=Math.max(0,w.trapLeft-held);step-=held;if(w.trapLeft<=1e-7){w.trapLeft=0;w.escapeLeft=.4;emit(s,"cage-break",(w.kind==="hornet"?"胡蜂挣脱捕虫网！":"野狼挣脱木笼！")+" 下次有效命中 "+Math.round(woodCaptureChance(w)*100)+"%（第"+(w.woodFailures+1)+"/8次）",{zone:zoneOf(w),x:w.x,y:w.y,r:.075,type:"wood",broken:true,invaderId:w.id});}if(step<=1e-7)continue;}w.age=ageBefore+step;w.bite=(Number(w.bite)||0)+step;const target=s.animals.filter(a=>zoneOf(a)===zoneOf(w)).reduce((b,a)=>!b||dist(w,a)<dist(w,b)?a:b,null);if(!target)continue;const protectedZone=dogActive(s,zoneOf(w)),attackDt=endless?Math.min(step,Math.max(0,INVADER_LIFE-ageBefore)):step;
 if(endless&&protectedZone&&!w.guardChecked&&w.age>=1){w.guardChecked=true;if(random()<automationRules.dog.captureChance){placeDrop(s,w.kind,w,w.zone);s.stats.captured++;s.stats.capturedByKind[w.kind]=(s.stats.capturedByKind[w.kind]||0)+1;w.retreat=true;emit(s,"bonus",(w.kind==="hornet"?"驱蜂护卫":"牧羊犬")+"成功抓获"+(w.kind==="hornet"?"胡蜂":"野狼")+"！请收集战利品。",{zone:zoneOf(w),guardCapture:true});continue}}
 move(w,target,attackDt,protectedZone?.059:.095);if(dist(w,target)>=INVADER_CONTACT_RADIUS)continue;
 if(endless){if(!applyContactDamage(s,target,attackDt,options))continue}else if(w.campaignKills>=1||w.bite<(protectedZone?5.5:3)||w.age<(protectedZone?8:5))continue;
 const loss=invasionLoss(s,w,target);if(loss&&!loss.allowed){if(endless&&target.health<=0)target.health=1;continue}const j=journey(s);if(j){j.invaderLosses[target.kind]=(j.invaderLosses[target.kind]||0)+1;j.attackers[w.kind]=(j.attackers[w.kind]||0)+1;}s.animals=s.animals.filter(a=>a.id!==target.id);s.stats.lost++;if(!endless)w.campaignKills=1;w.bite=0;emit(s,"danger",(w.kind==="hornet"?"胡蜂袭击了":"野狼偷走了")+"一只"+animals[target.kind].name,{zone:zoneOf(w),species:target.kind,retreated:!!loss?.retreated})}
 s.wolves=s.wolves.filter(w=>w.age<INVADER_LIFE-1e-7&&!w.retreat);refreshInvasionWaves(s);healClinic(s,dt);for(const d of s.drops)d.age+=dt;s.drops=s.drops.filter(d=>d.age<dropLife(d)-1e-7);
 for(const [k,b] of Object.entries(s.factory)){if(b.left>0){b.left=Math.max(0,b.left-dt);if(b.left===0&&b.pending){const f=factories[k];const p={x:f.side==="left"?.075:.925,y:({mill:.2,bakery:.5,spinner:.8,silkhouse:.20,silkloom:.50,loom:.2,creamery:.5,cheesehouse:.8,apiary:.20,honeybakery:.50})[k]};for(let j=0;j<b.pending;j++){const col=j%4,row=Math.floor(j/4);placeDrop(s,f.output,{x:p.x+(f.side==="left"?1:-1)*col*.071,y:p.y+(row-1)*.09})};const count=b.pending;b.pending=0;emit(s,"ready",f.name+" 加工完成",{factory:k,zone:zoneForFactory(k),count,output:f.output})}}}
 const tr=s.truck;if(tr.phase!=="idle"){tr.left=Math.max(0,tr.left-dt);if(tr.left===0){if(tr.phase==="out"){const j=journey(s);if(j)j.deliveries++;s.coins+=tr.value;s.stats.earned+=tr.value;recordSale(s,tr.cargo);const researchEarned=settleOrders(s,tr);for(const [k,n] of Object.entries(tr.cargo))s.stats.sold[k]=(s.stats.sold[k]||0)+n;emit(s,"cash","商场已收货，到账 "+tr.value+" 金币"+(researchEarned?" · 研究币 +"+researchEarned:""));tr.phase="back";tr.left=tr.total;evaluate(s)}else{s.truck={phase:"idle",left:0,total:0,cargo:{},value:0};emit(s,"info","货车已返回")}}}
 evaluate(s);if(options.stopOnInvasion&&out.invader)break;
 }return out}
function dispatch(s,a,random=Math.random){if(!a||!a.type)return false;if(a.type==="pause"){s.paused=!s.paused;return true}if(a.type==="area")return switchArea(s,a.area);if(a.type==="discard")return !s.complete&&discardStock(s,a.kind,a.qty);if(a.type==="stockReplace"){if(typeof a.enabled!=="boolean")return false;s.stockReplace=a.enabled;return true}if(s.complete||s.paused)return false;switch(a.type){case"clinicPriority":return setClinicPriority(s,a.priority);case"townBuild":return townBuild(s,a.id??a.kind);case"townResearch":return townResearch(s,a.kind??a.id);case"orderAccept":return orderAccept(s,a.id);case"automationBuy":return automationBuy(s,a.kind,a.zone??s.area);case"automationToggle":return automationToggle(s,a.kind,a.zone??s.area);case"landExpand":return landExpand(s,a.zone??s.area);case"area":return switchArea(s,a.area);case"stationBuy":return stationBuy(s,a.kind);case"stationHarvestAll":return harvestAllStations(s);case"stationHarvest":return stationHarvest(s,a.kind,Number(a.index));case"refill":return refill(s);case"plant":return plant(s,Number(a.x),Number(a.y));case"buy":return buy(s,a.kind,random);case"collectArea":return collectArea(s,a);case"collect":return collect(s,a.id);case"build":return build(s,a.kind);case"process":return process(s,a.kind);case"capture":return catchWolf(s,a.cage,Number(a.x),Number(a.y),random);case"ship":return ship(s,a.cargo);case"upgrade":return upgrade(s,a.kind);default:return false}}
function snapshot(s){return JSON.parse(JSON.stringify(s))}
return {VERSION,animals,items,factories,levels,cfg,newGame,dispatch,update,snapshot,progress,stockWeight,capacity,truckCapacity,wellCapacity,spawnWolf,upgradeRules,upgradeCost,factoryCost,factorySeconds,tripSeconds,migrate,animalUnlock,factoryUnlock,researchRules,sandboxIndex,normalizeProfile,normalizePlayerName,researchLevel,researchCost,purchaseResearch,clearReward,claimCampaignReward,firstResearchReward,replayResearchReward,available,applyProfile,productionInterval,zoneForAnimal,zoneForFactory,zoneForItem,zoneOf,areaUnlocked,switchArea,stationRules,stationCost,isNight,clockInfo,beginNightSkip,advanceNightSkip,DAY_SECONDS,NIGHT_SECONDS,SKIP_WORK_SECONDS,SKIP_REAL_SECONDS,businessInfo,marketPrice,cargoQuote,autoFillCargo,warehouseQuote,endlessSummary,normalizeEndingSummary,factoryBatch,landInfo,weatherInfo,automationRules,weatherRules,landCosts,factoryInputs,factoryReadyBatch,collectTargets,townInfo,townRules,townResearchRules,townRouteInfo,campaignGoldFor,campaignGold,applyCampaignGold,animalHealthRules,RELAXED_INVASION_MIN,RELAXED_INVASION_MAX,RELAXED_ZONE_GAP,woodCaptureChance,dropLife,dropQuantity,replacementPlan,apply:dispatch};
});
