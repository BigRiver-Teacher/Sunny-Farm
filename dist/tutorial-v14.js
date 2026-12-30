/* 晴野物语 V1.4 · 小棠的实际操作引导。
   独立 UMD 模块，不创建物资、不触发 gameplay dispatch、不联网。 */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.FarmTutorialV14=factory();
})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION=1,COUNT=6,STATES=["new","active","skipped","complete"];
const STEPS=[
  {title:"初到晴野小镇",short:"打开地图",line:"想学会经营，先去地图商铺。我陪你挑战第一关。"},
  {title:"开始你的第一关",short:"进入关卡",line:"选择鸡鸣小院，再点击进入；关卡目标会在那里等你。"},
  {title:"让土地长出嫩草",short:"浇水种草",line:"鸡、羊和牛喜欢新鲜草地。选浇水，然后点一处空地，亲手种下第一株草。"},
  {title:"收到第一份产物",short:"收集产物",line:"等动物产出后点产物，附近的商品会被收进仓库。注意仓库容量。"},
  {title:"把收获送进商场",short:"货运交易",line:"点货车的装货按钮，选择货物，确认出发；货车送达才会获得金币。"},
  {title:"管理属于你的庄园",short:"整理仓库",line:"满仓时可以整理仓库，留出新产物的空间。回到地图能进入自由庄园，小镇建筑与居民委托在那里等你。"}
];
const clampStep=n=>Number.isInteger(n)?Math.max(0,Math.min(COUNT-1,n)):0;
function normalize(raw){const p=raw&&raw.version===VERSION?raw:{};const status=STATES.includes(p.status)?p.status:"new";return {version:VERSION,status,step:status==="new"?0:status==="complete"?COUNT-1:clampStep(p.step)}}
function transition(raw,event){const p=normalize(raw);switch(event){case"replay":return {version:VERSION,status:"active",step:0};case"resume":return p.status==="new"?{...p,status:"active"}:p;case"continue":return p.status==="new"||p.status==="skipped"?{...p,status:"active"}:p;case"skip":return p.status==="active"||p.status==="new"?{...p,status:"skipped"}:p;case"next":return p.status!=="active"?p:p.step===COUNT-1?{...p,status:"complete"}:{...p,step:p.step+1};default:return p}}
function acceptedAction(step,action,ok){if(ok!==true||!action||typeof action.type!=="string")return false;return step===2&&action.type==="plant"||step===3&&(action.type==="collectArea"||action.type==="collect"||action.type==="stationHarvest"||action.type==="stationHarvestAll")||step===4&&action.type==="ship";}
function autoAdvance(p,ctx){return p.status==="active"&&(p.step===0&&ctx.page==="map"&&!ctx.modalKind||p.step===1&&ctx.page==="farm"&&ctx.campaign&&!ctx.modalKind)}
function description(step,ctx={}){
  const d=STEPS[clampStep(step)],out=(selector,instruction,extra={})=>({...d,selector,instruction,...extra});
  if(ctx.modalKind==="other")return out(null,"请先关闭当前窗口，再继续引导。",{hide:true});
  if(ctx.modalKind==="brief")return out("#brief-confirm","看看本关目标，再点「确认 · 开始游戏」。");
  if(ctx.modalKind==="cargo"&&step!==4)return out("#modal-close","先结束装货窗口，就可以继续引导。");
  if(ctx.modalKind==="discard"&&step===5)return out("#modal-close","仓库已经打开。你可以查看库存，不必现在丢弃任何商品。");
  if(ctx.page==="guide")return out("#guide-back","先返回游戏，图鉴里随时可以查资料。");
  if(ctx.page==="research")return out("#research-back","先返回大陆地图，我们继续体验经营。");
  if(step===0){
    if(ctx.page==="town")return out("#town-map-shop","点小镇中央的地图商铺。");
    if(ctx.page==="farm")return out("#levels","点右上角「地图」。");
    return out(null,"进入大陆地图后会继续。");
  }
  if(step===1){
    if(ctx.page==="town")return out("#town-map-shop","先打开地图商铺。");
    if(ctx.page==="map"&&ctx.firstSelected)return out('[data-fw-action="enter"]',"第一关已选好，点「进入关卡」。");
    if(ctx.page==="map")return out('[data-fw-node="0"]',"点地图上第 1 关「鸡鸣小院」。");
    if(ctx.page==="farm")return out("#levels","可以回地图选择第一关，或点下一步就在现在的庄园练习。");
  }
  if(step>=2&&ctx.page==="town")return out("#town-farm","先回农场，再跟着我做一次真实经营操作。");
  if(step>=2&&ctx.page==="map")return out('[data-fw-action="free"]',"点自由经营回到庄园，或者选一个已开放的关卡。");
  if(step>=2&&step<=4&&ctx.page==="farm"&&!ctx.modalKind&&ctx.paused&&!ctx.complete)return out("#pause","经营已暂停，点继续按钮让动物恢复活动。");
  if(step===2){
    if(ctx.waterEmpty)return out("#well","水量不足，可以花金币取水后继续，也可以先点下一步。");
    if(!ctx.waterSelected)return out("#water-tool","先点「浇水」。");
    return out("#field","点击高亮牧场内一处空地，成功种草后我就继续讲。");
  }
  if(step===3){
    if(!ctx.waterSelected)return out("#water-tool","使用浇水/拾取工具，然后点击产物。");
    if(ctx.hasDrop)return out("[data-drop]","点出现的产物；拾取成功后自动进入下一步。",{dynamic:true});
    if(ctx.hasHarvest)return out("#harvest-all","花园站点成熟后，可点一键收获或直接点击满箱/满房。");
    return out("#field","产物还没出现时，可以等一等，也可以点「下一步」先了解运输。");
  }
  if(step===4){
    if(ctx.modalKind==="cargo"){
      if(ctx.hasSend)return out("[data-send]","已选好商品，点「出发」提交一次真实订单。");
      return out("[data-fill]","使用装满货车，或按 + 选择商品；没货时先关闭窗口，继续收集。");
    }
    if(ctx.canShip)return out("#ship-button","点「装货并出发」，我会在装货窗口继续提示。");
    return out("#truck","货车暂不可用。有库存且车辆回到庄园时再装货，或先点下一步。");
  }
  if(step===5)return out("#warehouse-discard","点仓库的「整理」查看管理窗口，无需真正丢弃东西。");
  return out(null,"准备好时可以继续，或暂时结束引导。");
}
const same=(a,b)=>a.version===b.version&&a.status===b.status&&a.step===b.step;
function create(options){
  const doc=options.document||globalThis.document,win=options.window||globalThis.window;
  if(!doc||!win)throw Error("Tutorial UI requires a browser document");
  const getState=options.getState||(()=>null),getPage=options.getPage||(()=>""),getName=options.getName||(()=>""),getTutorial=options.getTutorial||(()=>null),core=options.core;
  let current=normalize(getTutorial()),panel=null,beacon=null,outline=null,interval=null,active=false,lastView="",lastTarget=null,oldScrollStep="";
  function el(sel){if(!sel)return null;try{return Array.from(doc.querySelectorAll(sel)).find(visible)||null}catch{return null}}
  function visible(node){if(!node?.isConnected||node.closest?.("[hidden]"))return false;const r=node.getBoundingClientRect();return r.width>0&&r.height>0&&win.getComputedStyle(node).visibility!=="hidden"&&win.getComputedStyle(node).display!=="none"}
  function isEnabled(node){return !!node&&!node.disabled&&node.getAttribute("aria-disabled")!=="true"}
  function text(node,value){value=String(value??"");if(node&&node.textContent!==value)node.textContent=value}
  function named(){const n=getName();return typeof n==="string"&&n.trim()?n.trim().slice(0,24):"庄园主"}
  function store(p){p=normalize(p);if(same(current,p))return;current=p;options.onUpdate?.({...p});}
  function context(){
    const s=getState(),page=getPage(),modal=el("#modal[open]");let modalKind="";
    if(modal){
      if(el("#brief-confirm"))modalKind="brief";
      else if(el("[data-send]")||el("[data-fill]"))modalKind="cargo";
      else if(el(".discard-panel")||el(".discard-confirm"))modalKind="discard";
      else modalKind="other";
    }
    const first=el('[data-fw-node="0"]'),drop=el("[data-drop]"),send=el("[data-send]"),ship=el("#ship-button"),water=el("#water-tool"),harvest=el("#harvest-all");
    return {page,modal,modalKind,campaign:!!s&&Number.isInteger(s.level)&&s.level<(core?.sandboxIndex??Number.MAX_SAFE_INTEGER),paused:s?.paused===true,complete:s?.complete===true,firstSelected:first?.getAttribute("aria-pressed")==="true",waterSelected:!!water?.classList.contains("selected"),waterEmpty:typeof s?.water==="number"&&s.water<=0,hasDrop:!!drop,hasHarvest:isEnabled(harvest),hasSend:isEnabled(send),canShip:isEnabled(ship)};
  }
  function makePanel(){
    const root=doc.createElement("aside");root.className="ft-panel";root.setAttribute("aria-label","村民小棠的新手引导");
    // Constant original artwork and structural markup only; dynamic player details use textContent.
    root.innerHTML='<div class="ft-guide-top"><span class="ft-avatar" aria-hidden="true"><i></i><b>棠</b></span><div class="ft-guide-meta"><strong>花匠小棠</strong><small>晴野村民 · 新手引导</small></div><span class="ft-step" aria-label="引导进度"></span></div><div class="ft-speech" role="status" aria-live="polite"><strong class="ft-title"></strong><p class="ft-line"></p><p class="ft-instruction"></p></div><div class="ft-actions"><button class="ft-skip" type="button">跳过引导</button><button class="ft-next" type="button">下一步</button></div>';
    root.querySelector(".ft-next").addEventListener("click",()=>next());
    root.querySelector(".ft-skip").addEventListener("click",()=>skip());
    return root;
  }
  function clearOutline(){if(outline){outline.classList.remove("ft-target");outline=null}if(beacon)beacon.hidden=true}
  function overlap(a,b){return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))}
  function positionPanel(target,inline){
    if(inline||!panel)return;
    const W=win.innerWidth,H=win.innerHeight,m=9,b=panel.getBoundingClientRect(),width=b.width||300,height=b.height||150;
    const right=Math.max(m,W-width-m),bottom=Math.max(m,H-height-m);
    const candidates=[[right,bottom],[m,bottom],[right,m],[m,m]];
    if(target){
      const r=target.getBoundingClientRect();
      candidates.push([Math.max(m,Math.min(right,r.left-width-16)),Math.max(m,Math.min(bottom,r.top))],[Math.max(m,Math.min(right,r.right+16)),Math.max(m,Math.min(bottom,r.top))],[Math.max(m,Math.min(right,r.left)),Math.max(m,Math.min(bottom,r.top-height-16))],[Math.max(m,Math.min(right,r.left)),Math.max(m,Math.min(bottom,r.bottom+16))]);
      candidates.sort((a,b)=>overlap({left:a[0],top:a[1],right:a[0]+width,bottom:a[1]+height},r)-overlap({left:b[0],top:b[1],right:b[0]+width,bottom:b[1]+height},r));
    }
    const [x,y]=candidates[0];panel.style.left=Math.round(x)+"px";panel.style.top=Math.round(y)+"px";panel.style.right="auto";panel.style.bottom="auto";
  }
  function point(target,inline){
    if(target!==outline){clearOutline();outline=target;if(target)target.classList.add("ft-target")}
    if(!target||!beacon||inline){if(beacon)beacon.hidden=true;return}
    const r=target.getBoundingClientRect(),W=win.innerWidth,H=win.innerHeight;
    if(r.bottom<=0||r.top>=H||r.right<=0||r.left>=W){beacon.hidden=true;return}
    beacon.classList.toggle("ft-down",r.top>=30);
    beacon.classList.toggle("ft-up",r.top<30);
    const x=Math.max(12,Math.min(W-12,r.left+r.width/2));
    const y=r.top>=30?Math.min(H-16,r.top-14):Math.max(16,Math.min(H-16,r.bottom+10));
    beacon.style.left=x+"px";beacon.style.top=y+"px";beacon.hidden=false;
  }
  function next(){
    if(!active)return;
    store(transition(current,"next"));if(current.status==="complete"){hide();options.onFinish?.("complete");return}lastView="";refresh()
  }
  function skip(){
    if(!active)return;
    store(transition(current,"skip"));hide();options.onFinish?.("skipped");
  }
  function clickCapture(evt){
    if(!active||current.step!==5)return;
    const target=evt.target.closest?.("#warehouse-discard,#town-discard");
    if(!isEnabled(target))return;
    // Observe the real game handler rather than dispatching a synthetic click.
    win.setTimeout(()=>{if(active&&current.step===5&&context().modalKind==="discard")next()},0);
  }
  function refresh(){
    if(!active||current.status!=="active")return;
    const ctx=context();
    if(autoAdvance(current,ctx)){next();return}
    const d=description(current.step,ctx);
    if(d.hide){if(panel)panel.hidden=true;clearOutline();return}
    if(!panel)panel=makePanel();if(!beacon){beacon=doc.createElement("div");beacon.className="ft-beacon";beacon.setAttribute("aria-hidden","true");doc.body.append(beacon)}
    const inline=!!ctx.modal,host=inline?(ctx.modal.querySelector(".modal-inner")||ctx.modal):doc.body;
    if(panel.parentNode!==host){host.append(panel);lastView=""}
    panel.hidden=false;panel.classList.toggle("ft-inline",inline);
    const view=[current.step,named(),d.instruction,inline].join("|");
    if(lastView!==view){
      text(panel.querySelector(".ft-step"),(current.step+1)+" / "+COUNT);
      text(panel.querySelector(".ft-title"),d.title);
      text(panel.querySelector(".ft-line"),named()+"，"+d.line);
      text(panel.querySelector(".ft-instruction"),d.instruction);
      text(panel.querySelector(".ft-next"),current.step===COUNT-1?"完成引导":"下一步");
      lastView=view;
    }
    const target=el(d.selector);
    const key=current.step+":"+String(d.selector);
    if(target&&target!==lastTarget&&!d.dynamic&&key!==oldScrollStep&&!inline){
      const r=target.getBoundingClientRect();
      if(r.top<0||r.bottom>win.innerHeight||r.left<0||r.right>win.innerWidth){try{target.scrollIntoView({block:"nearest",inline:"nearest",behavior:"auto"})}catch{}}
      oldScrollStep=key;
    }
    lastTarget=target;
    point(target,inline);
    positionPanel(target,inline);
  }
  function show(){
    if(current.status!=="active")return false;
    if(!active){active=true;doc.addEventListener("click",clickCapture,true);win.addEventListener("resize",refresh);interval=win.setInterval(refresh,240)}
    lastView="";oldScrollStep="";refresh();return true;
  }
  function hide(){
    active=false;if(interval!==null){win.clearInterval(interval);interval=null}
    doc.removeEventListener("click",clickCapture,true);win.removeEventListener("resize",refresh);clearOutline();panel?.remove();beacon?.remove();panel=null;beacon=null;lastView="";lastTarget=null;oldScrollStep="";
  }
  function resume(allowSkipped=false){
    current=normalize(getTutorial());
    store(transition(current,allowSkipped?"continue":"resume"));
    if(current.status!=="active"){hide();return false}
    return show();
  }
  function replay(){current=normalize(getTutorial());store(transition(current,"replay"));return show()}
  function notifyAction(action,ok){if(active&&acceptedAction(current.step,action,ok))next();}
  return {resume,replay,skip,next,refresh,notifyAction,stop:hide,getState:()=>({...current})};
}
return {VERSION,COUNT,STEPS,normalize,transition,acceptedAction,autoAdvance,description,create};
});
