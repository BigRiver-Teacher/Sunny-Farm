/* V6 town: live illustrated map, stable controls and building/progression inspection. */
(function(){
"use strict";
const C=FarmCore, coords={market:[19,39,23.9],windmill:[16,68,17.8],bridge:[76,33.5,16.5],research:[75.5,52.5,23],park:[82,77,26.9],clinic:[28,89,19.5]};
const fmt=n=>Math.floor(n).toLocaleString("zh-CN"), seg=n=>Math.max(0,Math.ceil(n||0))+" 秒";
let host,cb,selected="market",clinicTab="heal",lastRender=0,force=true;
const $=id=>host.querySelector("#"+id), safe=(x)=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const labels={market:"集市",windmill:"风车",bridge:"石桥",research:"研究所",park:"公园",clinic:"兽医诊所"};
const asset=id=>"assets/town/"+id+(id==="wasteland"?".svg":".webp");
const set=(el,value)=>{if(el.textContent!==String(value))el.textContent=value};
const update=(el,value)=>{if(el.dataset.sig!==value){el.dataset.sig=value;el.innerHTML=value}};
const item=(k)=>C.items[k]?.name||k;
function mount(h,callbacks){
 host=h;cb=callbacks;force=true;
 host.className="town-page";
 host.innerHTML='<header class="town-head"><div class="town-back"><button id="town-back">← 返回庄园</button><div><small>晴野物语 · 自由经营</small><h1>晴野小镇</h1></div></div><div class="town-stats"><span><small>金币</small><strong id="town-money">0</strong></span><span><small>第 <b id="town-day">1</b> 天</small><strong id="town-clock">06:00</strong></span><span class="town-growth"><small>建设进度 <b id="town-count">0/6</b></small><i><em id="town-growth-fill"></em></i></span></div><div class="town-nav"><button id="town-pause" title="恢复经营">▶</button><button id="town-audio" title="游戏设置" aria-label="游戏设置">⚙</button><button id="town-commissions" title="季节活动与居民委托">居民</button><button id="town-guide">图鉴</button><button id="town-farm">农场 <span class="town-alert" hidden>!</span></button><button id="town-garden">花园 <span class="town-alert" hidden>!</span></button></div></header><section class="town-content"><div class="town-map-area"><div class="town-map" aria-label="小镇地图"><img class="town-scenery" src="'+asset("town-background")+'" alt="河谷田园小镇，中间石板广场，六处建筑用地"><div class="town-night"></div><div class="town-plaza-note"><span>◆</span><b>晴野广场</b><small>建设属于你的乡间小镇</small></div>'+Object.entries(coords).map(([id,[x,y,w]])=>'<button class="town-plot" data-town-id="'+id+'" style="--x:'+x+'%;--y:'+y+'%;--w:'+w+'%" aria-label="'+labels[id]+'"><img src="'+asset("wasteland")+'" alt=""><span class="town-plot-tag"><b>'+labels[id]+'</b><small>待建造</small></span><i class="town-plot-progress" hidden><em></em></i></button>').join("")+'<button class="town-plot town-map-stall" id="town-map-shop" style="--x:44%;--y:43%;--w:17%" aria-label="地图商铺，进入大陆关卡地图"><img src="assets/town/map-shop.webp" alt=""><span class="town-plot-tag"><b>地图商铺</b><small>闯关 ›</small></span></button><div class="town-map-caption">点击建筑用地 · 地图商铺可进入关卡 · 小镇时间默认暂停</div></div></div><aside class="town-inspector"><div class="town-inspector-top"><span class="town-eyebrow">TOWN DEVELOPMENT</span><span id="town-rank">初生村落</span></div><div id="town-detail"></div><div id="town-town-notice" class="town-notice" role="status"></div><div id="town-action" class="town-action" hidden></div></aside><section class="town-inventory" aria-label="自由农场共享仓库"><div class="town-inventory-head"><b>共享仓库</b><span id="town-stock-cap">0 / 48 格</span><i class="town-stock-meter"><em id="town-stock-meter-fill"></em></i><div class="town-stock-estimates"><div class="stock-estimate" title="按当前市价计算全部仓库商品价值"><em>总货值</em><b id="town-stock-value">¥ 0</b></div><div class="stock-estimate" title="按装满货车策略与当前市价估算下一车收益；订单与价格会变化"><em>下一车预估</em><b id="town-next-value">¥ 0</b><span class="estimate-load" id="town-next-load"></span></div></div><small>两片庄园共用 · 建设直接扣除</small><button id="town-discard" title="整理共享仓库">整理</button></div><div id="town-stock-list" class="town-stock-list"></div></section></section><footer class="town-footer"><span id="town-footer-msg">从集市开始，逐渐修建繁荣小镇。</span><small>施工消耗真实库存 · 建设进度随经营时间推进</small></footer>';
 host.addEventListener("click",click);render(cb.getState(),true)
}
function click(e){
 const b=e.target.closest("button");if(!b||!host.contains(b)||b.disabled)return;
 if(b.dataset.townId){selected=b.dataset.townId;render(cb.getState(),true);$("town-detail").scrollTop=0;return}
 if(b.dataset.townBuild){cb.dispatch({type:"townBuild",id:b.dataset.townBuild});render(cb.getState(),true);return}
 if(b.dataset.townResearch){cb.dispatch({type:"townResearch",kind:b.dataset.townResearch});render(cb.getState(),true);return}
 if(b.dataset.clinicTab){clinicTab=b.dataset.clinicTab;render(cb.getState(),true);$("town-detail").scrollTop=0;return}
 if(b.dataset.clinicGuard){const zone=b.dataset.clinicGuard,m=C.businessInfo(cb.getState()).automation[zone]?.dog;if(m?.unlocked)cb.dispatch({type:m.owned?"automationToggle":"automationBuy",kind:"dog",zone});render(cb.getState(),true);return}
 if(b.dataset.clinicPriority){cb.dispatch({type:"clinicPriority",priority:b.dataset.clinicPriority});render(cb.getState(),true);return}
 if(b.id==="town-discard"){cb.discard?.();return}if(b.id==="town-audio"){cb.audio?.();return}if(b.id==="town-commissions"){cb.progression?.();return}if(b.id==="town-back")cb.back();if(b.id==="town-guide")cb.guide();if(b.id==="town-map-shop")cb.map();
 if(b.id==="town-farm")cb.area("farm");
 if(b.id==="town-garden")cb.area("garden");
 if(b.id==="town-pause"){cb.pause();render(cb.getState(),true)}
}
function materials(r,s){
 return Object.entries(r||{}).map(([k,n])=>'<span class="town-material '+((s.stock[k]||0)>=n?'enough':'short')+'">'+FarmArt.markup("item:"+k,C.items[k]?.icon||"")+'<span>'+safe(item(k))+'<b>'+fmt(s.stock[k]||0)+' / '+fmt(n)+'</b></span></span>').join("")
}
function detail(b,t,s){
 const busy=b.status==="building",done=b.status==="complete",active=t.activeBuild&&t.activeBuild!==b.id,
 prereq=(b.prerequisites||[]).filter(id=>t.buildings.find(v=>v.id===id)?.status!=="complete");
 let body='<div class="town-detail-art"><img src="'+asset(done?b.id:busy?"construction":"wasteland")+'" alt="'+safe(b.name)+'"><div><span class="town-state '+b.status+'">'+(done?"已完工":busy?"施工中":prereq.length?"待解锁":"待建造")+'</span><h2>'+safe(b.name)+'</h2><p>'+safe(b.description||b.benefit)+'</p></div></div><div class="town-benefit"><small>完工奖励</small><strong>'+safe(b.benefit)+'</strong></div>';
 if(done){
  body+='<div class="town-done">✓ 已投入使用 · 奖励生效</div>';
  if(b.id==="clinic"&&clinicTab==="heal"){const c=t.clinic||{},patient=c.patient,health=patient?Math.max(0,Math.min(100,patient.health)):100;body+='<div class="town-clinic-patient"><h3>当前治疗</h3>'+(patient?'<div class="town-clinic-animal">'+FarmArt.markup("animal:"+patient.kind,C.animals[patient.kind]?.icon||"")+'<div><b>'+safe(C.animals[patient.kind]?.name||"动物")+'</b><small>'+((patient.zone||"farm")==="garden"?"花园":"农场")+' · 健康 '+Math.ceil(health)+'%</small><span class="town-clinic-meter"><i style="width:'+health+'%"></i></span></div></div>':'<p>暂无符合治疗条件的受伤动物。</p>')+'<small>单个治疗名额 · 脱离袭击后自动恢复</small></div>'}
  if(b.id==="clinic"&&clinicTab==="guard"){const autom=C.businessInfo(s).automation;body+='<h3>庄园防护服务</h3><div class="town-guard-list">'+["farm","garden"].map(z=>{const m=autom[z].dog;return '<article class="town-guard-card"><span class="town-guard-icon">'+(z==="farm"?'🐕':'🛡')+'</span><div><header><b>'+safe(m.name)+'</b><small class="'+(m.owned&&m.enabled?'running':'')+'">'+(!m.unlocked?'待解锁':m.owned?(m.enabled?'守护中':'已暂停'):'未购置')+'</small></header><p>'+(z==="farm"?'农场 · 减缓野狼追逐':'花园 · 减缓胡蜂追逐')+'</p><small>'+fmt(m.upkeep)+' 金币 / '+m.interval+' 秒 · 15%直接捕获</small></div></article>'}).join("")+'</div><p class="town-guard-note">每次入侵只判定一次，未抓获则减缓追逐。两区分别购买及启停，与经营中心共享状态。</p>'}
  if(b.id==="bridge"&&t.route){body+='<div class="town-route"><b>'+safe(t.route.name)+'</b><span>单程 '+Number(t.route.seconds||0).toFixed(1)+' 秒</span></div>'}
  if(b.id==="research"){body+='<h3>高级改良</h3><div class="town-research-list">'+(t.research||[]).map(r=>'<article><header><b>'+safe(r.name)+'</b><span>Lv. '+r.level+'/'+r.max+'</span></header><p>'+safe(r.description)+'</p>'+(r.level<r.max?'<div class="town-cost-mini"><b>¥ '+fmt(r.cost)+'</b>'+materials(r.requirements||r.materials,s)+'</div><button data-town-research="'+r.kind+'" '+(!r.canBuy||s.paused?'disabled':'')+'>改良 '+fmt(r.cost)+' 金币</button>':'<small>已达到最高等级</small>')+'</article>').join("")+'</div>'}
  if(b.id==="park"){if(s.profile?.celebrationV14)body+='<div class="ending-memorial">✦ 晴野之光 · 全成就纪念奖杯</div>';body+='<h3>小镇纪念册</h3><div class="town-trophies">'+(t.trophies||[]).map(r=>'<article class="'+(r.unlocked?'unlocked':'')+'"><span class="town-trophy-emblem">'+(r.unlocked?'★':'☆')+'</span><div><b>'+safe(r.name)+'</b><small>'+safe(r.description)+'</small><i><em style="width:'+Math.min(100,100*(r.progress||0)/Math.max(1,r.target||1))+'%"></em></i><small>'+fmt(r.progress||0)+' / '+fmt(r.target||0)+'</small></div></article>').join("")+'</div>'}
 }else if(busy){let pct=Math.min(100,Math.max(0,100*(1-b.remaining/b.duration)));body+='<div class="town-build-working"><b>建造进行中</b><strong>'+seg(b.remaining)+'</strong><i><em style="width:'+pct+'%"></em></i><small>材料已经投入；可以返回农场继续经营。</small></div>'}
 else{body+='<h3>建设所需</h3><div class="town-gold-cost '+(s.coins>=b.cost?'enough':'short')+'"><span>金币</span><b>'+fmt(s.coins)+' / '+fmt(b.cost)+'</b></div><div class="town-material-grid">'+materials(b.requirements||b.materials,s)+'</div><p class="town-build-time">施工时间 · '+seg(b.duration)+'</p>'+(prereq.length?'<p class="town-restriction">先完成 '+prereq.map(id=>labels[id]||id).join("、")+'</p>':active?'<p class="town-restriction">目前正在施工：'+(labels[t.activeBuild]||t.activeBuild)+'</p>':s.paused?'<p class="town-restriction">经营已暂停，请先恢复。</p>':'')}
 return body
}
function areaProblems(s,area,includeRoutine=false){
 if(area==="garden"&&!C.areaUnlocked(s))return [];
 const list=[],animals=s.animals.filter(a=>C.zoneOf(a)===area);
 if(s.wolves.some(w=>C.zoneOf(w)===area))list.push(area==="farm"?"野狼入侵":"胡蜂入侵");const lost=s.invasionGuard?.[area]?.unseenLosses||0;if(lost)list.push(lost+" 只动物损失待查看");
 const hungry=animals.filter(a=>a.hunger<25).length;if(hungry)list.push(hungry+" 只动物饥饿");const injured=animals.filter(a=>Number.isFinite(a.health)&&a.health<70).length;if(injured)list.push(injured+" 只动物受伤");
 const expiring=s.drops.filter(d=>C.zoneOf(d)===area&&d.age>=C.dropLife(d)-15).reduce((sum,d)=>sum+C.dropQuantity(d),0);if(expiring)list.push(expiring+" 份产物即将消失");
 if(includeRoutine&&area==="garden"){const full=Object.entries(C.stationRules).reduce((n,[k,r])=>n+(s.stations[k]||[]).filter(v=>v===r.capacity).length,0);if(full)list.push(full+" 个工作区已满")}
 return list
}
function renderInventory(s,b){
 const used=C.stockWeight(s),cap=C.capacity(s),req=b.status==="empty"?(b.requirements||b.materials||{}):{};
 set($("town-stock-cap"),fmt(used)+" / "+fmt(cap)+" 格");
 const meter=$("town-stock-meter-fill"),width=Math.min(100,100*used/Math.max(1,cap))+"%";if(meter.style.width!==width)meter.style.width=width;
 $("town-stock-cap").classList.toggle("full",used>=cap);
 const quote=C.warehouseQuote(s);set($("town-stock-value"),"¥ "+fmt(quote.total));set($("town-next-value"),"¥ "+fmt(quote.next));set($("town-next-load"),quote.weight+"/"+quote.capacity+" 格"+(quote.weight<quote.capacity?" · 未满":" · 满载"));
 const groups=[{id:"farm",label:"原始农产",keys:["egg","milk","wool"]},{id:"food",label:"加工食品",keys:["flour","cake","butter","cheese","honeycake"]},{id:"textile",label:"纺织制品",keys:["yarn","cloth","silk","silkcloth"]},{id:"garden",label:"花园产物",keys:["cocoon","honey","honeyjar"]},{id:"capture",label:"捕获物",keys:["wolf","hornet"]}];
 const assigned=new Set(groups.flatMap(g=>g.keys)),extra=Object.keys(C.items).filter(k=>!assigned.has(k));if(extra.length)groups.push({id:"other",label:"其他",keys:extra});
 const list=$("town-stock-list"),structure=groups.map(g=>g.id+":"+g.keys.join(",")).join("|");
 if(list.dataset.structure!==structure){
  const card=k=>{const v=C.items[k];if(!v)return "";return '<div class="town-stock-item" data-stock-item="'+k+'">'+FarmArt.markup("item:"+k,v.icon)+'<span><small>'+safe(v.name)+'</small><b></b></span></div>'};
  list.innerHTML=groups.map(g=>'<section class="town-stock-group stock-group-'+g.id+'" data-stock-group="'+g.id+'" aria-label="'+safe(g.label)+'"><div class="stock-group-head"><i aria-hidden="true"></i><b>'+safe(g.label)+'</b></div><div class="stock-group-grid">'+g.keys.map(card).join("")+'</div></section>').join("");
  list.dataset.structure=structure;
 }
 for(const el of list.querySelectorAll("[data-stock-item]")){
  const k=el.dataset.stockItem,v=C.items[k],n=s.stock[k]||0,need=req[k]||0;
  el.classList.toggle("zero",!n);el.classList.toggle("required",!!need);el.classList.toggle("enough",!!need&&n>=need);el.classList.toggle("missing",!!need&&n<need);
  const title=v.name+" · "+fmt(n)+" 件 · 占 "+fmt(v.weight*n)+" 格"+(need?" · 当前建筑需要 "+need+" 件":"");
  if(el.title!==title)el.title=title;set(el.querySelector("b"),"×"+fmt(n));
 }
}
function render(s,immediate=false){
 if(!host||host.hidden)return;
 const now=performance.now();if(!immediate&&!force&&now-lastRender<280)return;force=false;lastRender=now;
 const t=C.townInfo(s);if(!t.enabled){cb.back();return}
 const clk=C.clockInfo(s);set($("town-money"),"¥ "+fmt(s.coins));set($("town-day"),clk.day);set($("town-clock"),String(clk.hour).padStart(2,"0")+":"+String(clk.minute).padStart(2,"0"));set($("town-count"),t.completed+"/"+t.total);
 $("town-growth-fill").style.width=100*t.completed/Math.max(1,t.total)+"%";
 set($("town-rank"),["初生村落","崭露头角","生机盎然","繁荣小镇","河谷名城","乡间胜地","田园明珠"][t.completed]||"田园明珠");
 const running=cb.isRunning?cb.isRunning():!s.paused;set($("town-pause"),running?"Ⅱ":"▶");$("town-pause").title=running?"暂停经营":"恢复经营";set(host.querySelector(".town-map-caption"),running?"点击建筑用地 · 地图商铺可进入关卡 · 农场和花园仍在运转":"点击建筑用地 · 地图商铺可进入关卡 · 时间已暂停");
 host.querySelector(".town-map").classList.toggle("night",C.isNight(s));
 const issues={farm:areaProblems(s,"farm"),garden:areaProblems(s,"garden")};
 for(const area of ["farm","garden"]){
   const btn=$("town-"+area),danger=issues[area].length>0,label=area==="farm"?"农场":"花园";
   btn.querySelector(".town-alert").hidden=!danger;
   btn.classList.toggle("town-danger",danger);btn.disabled=area==="garden"&&!C.areaUnlocked(s);
   btn.title=danger?label+"："+issues[area].join("、"):"前往"+label;btn.setAttribute("aria-label",btn.title);
 }
 for(const b of t.buildings){
   const btn=host.querySelector('[data-town-id="'+b.id+'"]');if(!btn)continue;
   const img=btn.querySelector("img"),progress=btn.querySelector(".town-plot-progress"),stage=b.status==="building"?"construction":b.status==="complete"?b.id:"wasteland";
   if(img.getAttribute("src")!==asset(stage))img.src=asset(stage);
   btn.dataset.stage=b.status;btn.dataset.locked=String(!!b.locked);btn.title=b.status==="empty"?b.name+" · 开荒 "+fmt(b.cost)+" 金币"+(b.locked?" · 先完成前置建筑":"") : b.name+" · "+(b.status==="building"?"施工中":"已完工");btn.classList.toggle("selected",selected===b.id);btn.setAttribute("aria-pressed",selected===b.id?"true":"false");btn.setAttribute("aria-label",btn.title);
   set(btn.querySelector("b"),b.name);set(btn.querySelector("small"),b.status==="complete"?"已完工":b.status==="building"?seg(b.remaining):"¥ "+fmt(b.cost));
   progress.hidden=b.status!=="building";progress.querySelector("em").style.width=b.status==="building"?Math.min(100,Math.max(0,100*(1-b.remaining/b.duration)))+"%":"0";
 }
 const current=t.buildings.find(b=>b.id===selected)||t.buildings[0];if(!current)return;
 update($("town-detail"),detail(current,t,s));renderInventory(s,current);FarmUpgradeArt.update(s);
 const action=$("town-action"),clinicControl=current.id==="clinic"&&current.status==="complete";action.hidden=current.status!=="empty"&&!clinicControl;if(clinicControl){
 const mode=t.clinic?.priority||"low",autom=C.businessInfo(s).automation;
 const tabs='<div class="town-clinic-tabs">'+[["heal","治疗服务"],["guard","防护服务"]].map(([k,n])=>'<button data-clinic-tab="'+k+'" class="'+(clinicTab===k?'active':'')+'" aria-pressed="'+(clinicTab===k)+'">'+n+'</button>').join("")+'</div>';
 const content=clinicTab==="heal"?'<div class="town-clinic-priority"><small>治疗优先级</small><div>'+[["low","低血量"],["value","高价值"],["recent","最近受伤"]].map(([k,n])=>'<button data-clinic-priority="'+k+'" class="'+(mode===k?'active':'')+'" aria-pressed="'+(mode===k)+'" '+(s.paused?'disabled':'')+'>'+n+'</button>').join("")+'</div></div>':'<div class="town-guard-actions">'+["farm","garden"].map(z=>{const m=autom[z].dog;return '<button data-clinic-guard="'+z+'" '+(s.paused||!m.unlocked||(!m.owned&&s.coins<m.cost)?'disabled':'')+' title="'+safe(m.name)+'">'+(z==="farm"?'农场':'花园')+' · '+(!m.unlocked?'未解锁':m.owned?(m.enabled?'暂停':'开启'):'购置 '+fmt(m.cost))+'</button>'}).join("")+'</div>';
 update(action,tabs+content)
 }else if(!action.hidden)update(action,'<button class="town-build-button" data-town-build="'+current.id+'" '+(!current.canBuild||s.paused?'disabled':'')+'>开始建设 · '+fmt(current.cost)+' 金币</button>');else update(action,"");
 const notices={farm:issues.farm,garden:areaProblems(s,"garden",true)};
 const threat=["farm","garden"].filter(z=>notices[z].length).map(z=>(z==="farm"?"农场":"花园")+"："+notices[z].join("、")).join("；");
 set($("town-town-notice"),threat|| (t.activeBuild?"施工中："+(labels[t.activeBuild]||t.activeBuild):t.completed===t.total?"六座建筑全部建成，继续完成小镇纪念册。":"点击地图选择建筑，补齐所需材料。"));
 $("town-town-notice").classList.toggle("danger",!!threat);
 const e=s.events.at(-1);set($("town-footer-msg"),e?.message||"欢迎来到晴野小镇");
}
let buildingTimer=0;
function notifyBuilding(b){
 if(!host||host.hidden||!b)return;
 const btn=host.querySelector('[data-town-id="'+b.id+'"]');if(!btn)return;
 host.querySelector(".town-construction-celebration")?.remove();
 const box=document.createElement("div");box.className="town-construction-celebration";box.setAttribute("role","status");
 const mark=document.createElement("span");mark.className="construction-medal";mark.textContent="✦";
 const names=document.createElement("div"),h=document.createElement("strong"),p=document.createElement("small");h.textContent=b.name+" 建设成功！";p.textContent=b.benefit||"晴野小镇又向前一步！";names.append(h,p);box.append(mark,names);
 host.querySelector(".town-map").append(box);
 btn.classList.remove("town-built-celebrate");void btn.offsetWidth;btn.classList.add("town-built-celebrate");
 clearTimeout(buildingTimer);buildingTimer=setTimeout(()=>{box.remove();btn.classList.remove("town-built-celebrate")},4600);
}
window.FarmTown={mount,render,notifyBuilding};
})();
