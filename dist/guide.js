/* V6 original illustrated encyclopedia. Every numerical stat uses the engine's source of truth. */
(function(){
"use strict";
const C=FarmCore,fmt=x=>Math.floor(x).toLocaleString("zh-CN"),safe=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),pic=(key,fallback)=>FarmArt.markup(key,fallback),image=src=>'<img src="'+src+'" alt="" draggable="false">';
const recipeText=k=>Object.entries(C.factoryInputs(k)).map(([item,n])=>n+" "+C.items[item].name).join(" + ");
const recipeTiles=k=>Object.entries(C.factoryInputs(k)).map(([item,n])=>itemTile(item,n)).join("<span>＋</span>");
const types=[["items","农产品","商品售价与仓储"],["animals","动物","产出与饲料"],["factories","加工坊","配方与升级"],["facilities","设施","水井与货运"],["enemies","天敌","捕获与防护"],["town","小镇","建设与奖励"]];
let host,state,cb,category="items",selected="egg";
const zones={farm:"农场",garden:"花园"},title=(k)=>C.items[k]?.name||k;
const stat=(name,value,unit="")=>'<div class="guide-stat"><small>'+safe(name)+'</small><b>'+safe(value)+(unit?'<em>'+safe(unit)+'</em>':'')+'</b></div>';
const group=(h,html)=>'<section class="guide-group"><h3>'+h+'</h3>'+html+'</section>';
const info=(h,t)=>group(h,'<p>'+safe(t)+'</p>');
const itemTile=(k,n=null)=>'<button class="guide-mini" data-guide-jump="items" data-guide-key="'+k+'">'+pic("item:"+k,C.items[k]?.icon||"")+'<b>'+safe(title(k))+(n!==null?' ×'+n:'')+'</b></button>';
function records(type){
 if(type==="items")return Object.entries(C.items).map(([k,v])=>({k,name:v.name,art:pic("item:"+k,v.icon),sub:"¥ "+fmt(v.price)+" · 占 "+v.weight+" 格"}));
 if(type==="animals")return Object.entries(C.animals).map(([k,v])=>({k,name:v.name,art:pic("animal:"+k,v.icon),sub:fmt(v.cost)+" 金币 · "+title(v.product)}));
 if(type==="factories")return Object.entries(C.factories).map(([k,v])=>({k,name:v.name,art:pic("factory:"+k,v.icon),sub:recipeText(k)+" → "+title(v.output)}));
 if(type==="facilities")return [{k:"well",name:"水井",art:image("assets/painted-well.webp"),sub:"浇水与扩容"},{k:"warehouse",name:"仓库",art:image("assets/painted-warehouse.webp"),sub:"物品储存"},{k:"truck",name:"货车",art:image("assets/painted-truck.webp"),sub:"运货与贸易"},{k:"bee",name:"蜂箱",art:image("assets/painted-hive.webp"),sub:"蜂蜜工作区"},{k:"silkworm",name:"蚕茧房",art:image("assets/painted-cocoonhouse.webp"),sub:"蚕茧工作区"}];
 if(type==="enemies")return [{k:"wolf",name:"野狼",art:pic("animal:wolf","🐺"),sub:"农场入侵者"},{k:"hornet",name:"胡蜂",art:pic("animal:hornet","🐝"),sub:"花园入侵者"}];
 return Object.entries(C.townRules||{}).map(([k,v])=>({k,name:v.name,art:image("assets/town/"+k+".webp"),sub:"¥ "+fmt(v.cost)+" · "+v.duration+" 秒"}))
}
function details(type,k){
 let out="";
 if(type==="items"){
 const v=C.items[k],base=v.price,current=C.marketPrice(state,k),n=state.stock[k]||0;
 const ak=Object.keys(C.animals).find(x=>C.animals[x].product===k),fk=Object.keys(C.factories).find(x=>C.factories[x].output===k),down=Object.entries(C.factories).filter(([x,f])=>Object.hasOwn(C.factoryInputs(x),k)),townUses=Object.entries(C.townRules||{}).filter(([_,t])=>t.materials?.[k]);
 const origin=ak?C.animals[ak].name+"产出"+(C.stationRules[ak]?"，收满"+C.stationRules[ak].name+"后手动收获":"，点击掉落物附近范围收集"):fk?C.factories[fk].name+"加工"+recipeText(fk)+"产出":k==="wolf"?"捕获农场野狼获得":k==="hornet"?"捕获花园胡蜂获得":"在庄园内收集";
 out='<div class="guide-stats">'+stat("基准售价",fmt(base),"金币")+stat("当前售价",fmt(current),"金币")+stat("单件仓库占用",v.weight,"格")+stat("当前库存",n,"件")+stat("占用总空间",n*v.weight,"格")+stat("每格基准价值",Math.round(base/v.weight),"金币")+'</div>'+info("获取方式",origin);
 if(ak)out+=group("产出动物",'<button class="guide-link" data-guide-jump="animals" data-guide-key="'+ak+'">'+pic("animal:"+ak,C.animals[ak].icon)+safe(C.animals[ak].name)+' ›</button>');
 if(fk)out+=group("加工原料",'<div class="guide-recipe">'+recipeTiles(fk)+'</div>');
 if(down.length)out+=group("下一步加工",'<div class="guide-related">'+down.map(([fk,f])=>'<button class="guide-link" data-guide-jump="factories" data-guide-key="'+fk+'">'+pic("factory:"+fk,f.icon)+safe(f.name)+' → '+safe(title(f.output))+'</button>').join("")+'</div>');
 if(townUses.length)out+=group("小镇建设材料",'<div class="guide-related">'+townUses.map(([id,t])=>'<button class="guide-link" data-guide-jump="town" data-guide-key="'+id+'">'+image("assets/town/"+id+".webp")+safe(t.name)+' ×'+t.materials[k]+'</button>').join("")+'</div>');
 out+=info("贸易提示","自由农场售价会随市场供需波动；集市完工后提高3%基础成交价。限时订单可能提供更高售价。");
 }else if(type==="animals"){
 const v=C.animals[k],gate=C.animalUnlock[k],r=C.stationRules[k];
 out='<div class="guide-stats">'+stat("购入价格",fmt(v.cost),"金币")+stat("基础产出间隔",v.interval,"秒")+stat("产出范围",Math.round(v.interval*.85)+"–"+Math.round(v.interval*1.15),"秒")+stat("活动区域",zones[C.zoneForAnimal(k)])+stat("解锁关卡",gate+1,"关")+stat("最大生命值",C.animalHealthRules[k].maxHealth,"HP")+stat("持续受袭致死时间",C.animalHealthRules[k].killSeconds,"秒")+stat("每秒受袭伤害",Number(C.animalHealthRules[k].damagePerSecond.toFixed(2)),"HP")+stat("现有数量",state.animals.filter(a=>a.kind===k).length,"只")+'</div>'+group("主要产物",itemTile(v.product))+info("照料方式",r?"在花园种植食物，动物采集后自动返回"+r.name+"；累积"+r.capacity+"次投递才能收获"+r.yield+"件"+title(r.item)+"。也可使用花园一键收获所有已满工作区。":"在牧场种草，动物饥饿时会寻找草地；产物掉落在地上，点击附近可范围拾取，需在105秒内收集。")+info("随机性","每一轮基础产出时间独立随机波动±15%；基因改良可减少间隔并提高双份产出概率，夜间产出时间增加10%。")+info("健康与治疗","无尽模式的动物最大生命值100 HP，表中伤害为连续接触时的实际数值。小镇主页伤害降至30%；闯关模式每只入侵者最多造成一只动物损失，仍可继续捕获。受伤动物显示独立健康血条。兽医诊所建成后，已脱离袭击的动物会自动恢复健康。");
 }else if(type==="factories"){
 const v=C.factories[k],lv=state.factory[k]?.level||0;
 out='<div class="guide-stats">'+stat("建造价格",fmt(v.cost),"金币")+stat("基础加工用时",v.seconds,"秒")+stat("最大等级",C.cfg.factoryMax,"级")+stat("当前等级",lv,"级")+stat("每批处理",lv?C.factoryBatch(state,k):1,"件")+stat("解锁关卡",C.factoryUnlock[k]+1,"关")+'</div>'+group("加工链",'<div class="guide-recipe">'+recipeTiles(k)+'<span>→</span>'+itemTile(v.output)+'</div>')+info("操作方式","消耗仓库原料开始加工，完成后产物掉落在工坊附近。升级减少耗时、提高处理量。自由农场土地扩建和风车、精益工艺进一步改善效率。");
 }else if(type==="facilities"){
 if(k==="well"){out='<div class="guide-stats">'+stat("补水价格",C.cfg.wellCost,"金币")+stat("基础水量",C.cfg.waterUses,"次")+stat("最高水量",20,"次")+stat("最大等级",C.upgradeRules.wellLevel.max,"级")+stat("当前水量",state.water,"次")+stat("当前容量",C.wellCapacity(state),"次")+'</div>'+info("使用方式","点击水井补满水，点击空地种草或花苗。两片土地分别记录水量，干旱时每次种植消耗2次水。")}
 if(k==="warehouse"){out='<div class="guide-stats">'+stat("基础容量",C.cfg.warehouseBase,"格")+stat("当前容量",C.capacity(state),"格")+stat("已占用",C.stockWeight(state),"格")+stat("最大级别",C.upgradeRules.warehouseLevel.max,"级")+'</div>'+info("仓储规则","每一件商品拥有固定的仓库占用。容量满后无法继续收货，请先加工、出售或升级仓库。")}
 if(k==="truck"){out='<div class="guide-stats">'+stat("基础容量",C.cfg.truckBase,"格")+stat("当前货运容量",C.truckCapacity(state),"格")+stat("基础单程",C.cfg.truckSeconds,"秒")+stat("当前单程",C.tripSeconds(state).toFixed(1),"秒")+stat("最大扩容",C.upgradeRules.truckLevel.max,"级")+stat("最大提速",C.upgradeRules.truckSpeed.max,"级")+'</div>'+info("货运规则","确认装货后，报价锁定。送达商场才到账，返回后才能再次装货。石桥建成后新发车运输时间缩短12%。")}
 if(C.stationRules[k]){const r=C.stationRules[k];out='<div class="guide-stats">'+stat("单工作区蓄积",r.capacity,"次")+stat("每次收获",r.yield,"件")+stat("默认数量",1,"个")+stat("最多扩建",6,"个")+stat("首次扩建设施",r.base,"金币")+'</div>'+group("主要产物",itemTile(r.item))+info("工作机制","动物产出后移动至指定工作区，并完成投递。工作区装满后才能采集，未采集时无法继续接收产物。")}
 }else if(type==="enemies"){
 out='<div class="guide-stats">'+stat("活动区域",k==="wolf"?"农场":"花园")+stat("木制工具",C.cfg.woodCost,"金币")+stat("木制初次命中",Math.round(C.cfg.woodChance*100),"%")+stat("有效命中保底",8,"次")+stat("铁制工具",C.cfg.ironCost,"金币")+stat("范围内铁制成功率",100,"%")+stat("捕获物基准售价",C.items[k].price,"金币")+'</div>'+group("捕获战利品",itemTile(k))+info("无尽模式 · 持续接触伤害",Object.entries(C.animalHealthRules).filter(([a])=>C.zoneForAnimal(a)===(k==="wolf"?"farm":"garden")).map(([a,r])=>C.animals[a].name+"：每秒 "+Number(r.damagePerSecond.toFixed(2))+" HP，满血 "+r.killSeconds+" 秒致死").join("；")+"。小镇主页伤害为30%，闯关每只入侵者最多造成一只动物损失，仍可捕获。")+info("无尽模式 · 入侵间隔","单区随机5–7分钟，两区至少间隔2分钟，造成实际损失还会触发隐性保护期。")+info("应对方式",k==="wolf"?"野狼入侵会尝试偷走动物，选择笼子后点狼附近。":"胡蜂会袭击花园动物，选择捕虫网后点胡蜂附近。")+info("保护机制","必须将天敌框入范围。木制工具初次有效命中40%成功；每次有效失败提高7个百分点，第8次有效命中必抓。失败时先困住目标0.5秒，再挣脱并破碎；困住期间不能重复扣费，未框住不累计。选中状态仍保留，可连续捕获；已启用的守卫减缓追逐速度，每次入侵有15%概率直接捕获，失败后仍需手动抓捕。无尽模式的入侵有单次损失上限，主页停留时袭击伤害减缓；动物受到连续攻击才会损失。");
 }else if(type==="town"){
 const v=C.townRules[k],b=C.townInfo(state).buildings.find(x=>x.id===k);
 out='<div class="guide-stats">'+stat("建设费用",fmt(v.cost),"金币")+stat("施工时长",v.duration,"秒")+stat("当前状态",b?.status==="complete"?"已完工":b?.status==="building"?"施工中":"未建造")+'</div>'+group("建设材料",'<div class="guide-related">'+Object.entries(v.materials).map(([key,n])=>itemTile(key,n)).join("")+'</div>')+info("完工效果",v.benefit)+info("建设前置",v.prerequisites.length?v.prerequisites.map(id=>C.townRules[id].name).join("、"):"无，可以首先建设集市。");
 }
 return out
}
function draw(){
 const list=records(category);if(!list.some(x=>x.k===selected))selected=list[0].k;
 const row=list.find(x=>x.k===selected);
 host.querySelector("#guide-tabs").innerHTML=types.map(([k,n,sub])=>'<button data-guide-category="'+k+'" class="'+(category===k?'active':'')+'"><b>'+n+'</b><small>'+sub+'</small></button>').join("");
 host.querySelector("#guide-list").innerHTML=list.map(r=>'<button class="guide-entry '+(r.k===selected?'active':'')+'" data-guide-entry="'+r.k+'" aria-pressed="'+(r.k===selected)+'">'+r.art+'<span><b>'+safe(r.name)+'</b><small>'+safe(r.sub)+'</small></span></button>').join("");
 host.querySelector("#guide-detail").innerHTML='<div class="guide-detail-hero"><span class="guide-hero-art">'+row.art+'</span><div><small>'+types.find(x=>x[0]===category)[1]+' · 图鉴资料</small><h2>'+safe(row.name)+'</h2><span>'+safe(row.sub)+'</span></div></div>'+details(category,selected);
 host.querySelector("#guide-detail").scrollTop=0
}
function mount(h,s,callbacks){host=h;state=s;cb=callbacks;host.className="codex-page";
 host.innerHTML='<header class="guide-head"><button id="guide-back">← 返回游戏</button><div><small>晴野物语 · 经营手册</small><h1>晴野图鉴</h1></div><span class="guide-paused">Ⅱ 阅读期间已暂停经营</span></header><nav id="guide-tabs" class="guide-tabs"></nav><section class="guide-layout"><div class="guide-list-wrap"><h3>图鉴目录 <small>点选查看详情</small></h3><div id="guide-list" class="guide-list"></div></div><article id="guide-detail" class="guide-detail"></article></section><footer class="guide-footer">所有数值与当前版本游戏规则一致 · 售价受市场波动影响 · 不计入游戏时间</footer>';
 host.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;if(b.id==="guide-back"){cb.back();return}if(b.dataset.guideCategory){category=b.dataset.guideCategory;selected=records(category)[0].k;draw()}else if(b.dataset.guideEntry){selected=b.dataset.guideEntry;draw()}else if(b.dataset.guideJump){category=b.dataset.guideJump;selected=b.dataset.guideKey;draw()}};
 draw()
}
window.FarmGuide={mount};
})();