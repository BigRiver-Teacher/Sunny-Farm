/* Portable player saves. Schema is independent of game balance adjustments. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory(require("./engine.js"));else root.FarmSaveCodec=factory(root.FarmCore)})(typeof globalThis!=="undefined"?globalThis:this,function(C){
"use strict";
const FORMAT="qingye-story-save",SCHEMA=1,MAX=2*1024*1024;
const rec=x=>x!==null&&typeof x==="object"&&!Array.isArray(x),integer=x=>Number.isSafeInteger(x)&&x>=0,number=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0;
function requireThat(v,msg){if(!v)throw Error(msg)}
function checkTree(root){let stack=[root],visited=0;while(stack.length){const x=stack.pop();if(x===null||typeof x!=="object")continue;requireThat(++visited<=40000,"存档结构过大");for(const key of Object.keys(x)){requireThat(!["__proto__","prototype","constructor"].includes(key),"存档含有不安全的字段");stack.push(x[key])}}}
function cleanSnapshot(s){const out=C.snapshot(s);out.paused=false;out.events=[];return out}
function checkStock(x){requireThat(rec(x),"库存数据无效");for(const [k,n]of Object.entries(x))requireThat(Object.hasOwn(C.items,k)&&integer(n),"未知商品或无效数量")}
function checkState(raw,profile,endlessOnly=false){
 requireThat(rec(raw)&&raw.version===C.VERSION&&Number.isInteger(raw.level)&&!!C.levels[raw.level],"不支持的游戏存档版本");
 requireThat(!endlessOnly||raw.level===C.sandboxIndex,"自由农场存档无效");requireThat(number(raw.coins)&&raw.coins<=Number.MAX_SAFE_INTEGER&&number(raw.time),"金币或时间字段无效");
 for(const key of ["animals","grass","drops","wolves"])requireThat(Array.isArray(raw[key])&&raw[key].length<=5000,"场景数据不完整");
 for(const a of raw.animals)requireThat(rec(a)&&Object.hasOwn(C.animals,a.kind)&&integer(a.id)&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.hunger)&&rec(a.target)&&Number.isFinite(a.target.x)&&Number.isFinite(a.target.y),"动物数据无效");
 for(const d of raw.drops){requireThat(rec(d)&&Object.hasOwn(C.items,d.kind)&&integer(d.id)&&Number.isFinite(d.x)&&Number.isFinite(d.y),"产物数据无效");if(d.discarded===true)requireThat(Number.isSafeInteger(d.qty)&&d.qty>0&&d.qty<=100000&&Number.isFinite(d.age)&&d.age>=0,"丢弃物品堆叠数据无效")}
 for(const list of [raw.grass,raw.wolves])for(const a of list)requireThat(rec(a)&&integer(a.id)&&Number.isFinite(a.x)&&Number.isFinite(a.y),"场景坐标无效");
 requireThat(integer(raw.nextId)&&raw.nextId>0,"场景编号无效");for(const k of Object.keys(C.upgradeRules))requireThat(integer(raw[k])&&raw[k]>=1&&raw[k]<=C.upgradeRules[k].max,"设施等级无效");
 checkStock(raw.stock);requireThat(rec(raw.factory)&&rec(raw.stats)&&rec(raw.stats.collected)&&rec(raw.stats.sold)&&rec(raw.truck),"生产或统计数据缺失");
 for(const [k,f]of Object.entries(raw.factory)){requireThat(Object.hasOwn(C.factories,k)&&rec(f)&&integer(f.level)&&f.level<=C.cfg.factoryMax&&number(f.left)&&number(f.total)&&integer(f.pending)&&f.pending<=100,"工坊数据无效")}
 for(const k of ["collected","sold"])checkStock(raw.stats[k]);requireThat(["idle","out","back"].includes(raw.truck.phase)&&number(raw.truck.left)&&number(raw.truck.total)&&number(raw.truck.value),"货车状态无效");if(raw.truck.cargo)checkStock(raw.truck.cargo);
 const s=C.migrate(cleanSnapshot(raw));C.applyProfile(s,profile);s.events=[];s.paused=false;
 requireThat(number(s.coins)&&number(C.stockWeight(s))&&C.stockWeight(s)<=C.capacity(s),"仓库容量或金币数据无效");
 if(C.levels[s.level].sandbox){C.businessInfo(s);C.townInfo(s)}
 return s
}
function pack({active,endless,campaign=null,profile,completed,slot=""}){
 requireThat(rec(active),"当前存档不存在");return {format:FORMAT,schemaVersion:SCHEMA,createdAt:new Date().toISOString(),slot:String(slot),data:{active:cleanSnapshot(active),endless:active.level===C.sandboxIndex?cleanSnapshot(active):endless?cleanSnapshot(endless):null,campaign:active.level<C.sandboxIndex?cleanSnapshot(active):campaign?cleanSnapshot(campaign):null,profile:C.snapshot(profile),completed:[...completed]}}
}
function decode(input,slot=""){
 let obj;if(typeof input==="string"){requireThat(input.length<=MAX,"文件超过2MB");try{obj=JSON.parse(input.replace(/^\uFEFF/,""))}catch{throw Error("文件不是有效的JSON存档")}}else obj=C.snapshot(input);
 requireThat(rec(obj)&&obj.format===FORMAT&&obj.schemaVersion===SCHEMA&&rec(obj.data),"这不是支持的晴野物语存档");requireThat(obj.slot===slot,"测试档与正式档不能互相覆盖");checkTree(obj);
 const a=obj.data;requireThat(rec(a.profile)&&Array.isArray(a.completed)&&a.completed.length<=C.sandboxIndex,"关卡与养成数据无效");
 const profile=C.normalizeProfile(a.profile),active=checkState(a.active,profile),endless=active.level===C.sandboxIndex?cleanSnapshot(active):a.endless===null?null:checkState(a.endless,profile,true);
 const campaign=active.level<C.sandboxIndex?cleanSnapshot(active):a.campaign==null?null:checkState(a.campaign,profile);requireThat(!campaign||campaign.level<C.sandboxIndex,"闯关存档无效");
 const completed=[...new Set([...a.completed.filter(i=>Number.isInteger(i)&&i>=0&&i<C.sandboxIndex),...Object.keys(profile.stars).map(Number)])];
 return {format:FORMAT,schemaVersion:SCHEMA,createdAt:typeof obj.createdAt==="string"?obj.createdAt:"",slot,data:{active,endless,campaign,profile,completed}}
}
return {FORMAT,SCHEMA,MAX,pack,decode}
});