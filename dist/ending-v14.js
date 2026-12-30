/* Final celebration, unlocked from the six real town trophies and six buildings. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FarmEnding=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
"use strict";
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function eligible(t){return !!(t?.enabled&&t.buildings?.length&&t.trophies?.length&&t.buildings.every(b=>b.status==="complete")&&t.trophies.every(a=>a.unlocked===true))}
const plots=[["market",19,39,23.9],["windmill",16,68,17.8],["bridge",76,33.5,16.5],["research",75.5,52.5,23],["park",82,77,26.9],["clinic",28,89,19.5]];
const bursts=[[22,23,0.8,"#fee6a4"],[65,14,1.4,"#e4c2ff"],[47,35,2.1,"#ffd190"],[85,34,2.7,"#aceae0"],[13,43,3.2,"#f2b3ab"],[72,23,3.8,"#ffe7b3"]];

/* Original vector villagers, composed around six distinct roles and celebratory gestures.
   Each face, hair silhouette, apron, accessory and action is built at sprite scale. */
const villagers=[
 {name:"林伯",skin:"#e8b984",hair:"#bfc6bd",top:"#9a8060",dark:"#6b5c49",under:"#c6a873",pants:"#524d49",shoe:"#554234",hairStyle:"elder",outfit:"vest",pose:"wave",x:13,scale:.96,depth:12,dir:-1},
 {name:"阿禾",skin:"#e6b17d",hair:"#6d4330",top:"#b9a16b",dark:"#716547",under:"#f1d5a2",pants:"#63705d",shoe:"#69503a",hairStyle:"straw",outfit:"apron",pose:"clap",x:28,scale:.92,depth:4,dir:1},
 {name:"小棠",skin:"#f2c49c",hair:"#754e39",top:"#c77d73",dark:"#985e56",under:"#f1cfa5",pants:"#b99474",shoe:"#7c5746",hairStyle:"ribbons",outfit:"dress",pose:"basket",x:43,scale:.81,depth:-3,dir:1},
 {name:"阿织",skin:"#efd0aa",hair:"#604637",top:"#809c81",dark:"#526d60",under:"#dfdfbc",pants:"#726e61",shoe:"#625142",hairStyle:"braid",outfit:"dress",pose:"greet",x:58,scale:.91,depth:-2,dir:-1},
 {name:"阿牧",skin:"#dca573",hair:"#4c4239",top:"#6d94a2",dark:"#496c76",under:"#b8ccd0",pants:"#6b6251",shoe:"#5e4735",hairStyle:"scarf",outfit:"shirt",pose:"wave",x:73,scale:1.04,depth:6,dir:1},
 {name:"果果",skin:"#edbb91",hair:"#8b592f",top:"#dca955",dark:"#a47b40",under:"#f3d48c",pants:"#759076",shoe:"#76583e",hairStyle:"bun",outfit:"overalls",pose:"cheer",x:87,scale:.73,depth:0,dir:-1}
];
const stroke="#4b3c31";
function hairBack(v){
 if(v.hairStyle==="ribbons")return '<path fill="'+v.hair+'" d="M27 37C8 37 15 67 7 77q14 4 24-13l10-22m32-5c19 0 12 30 20 40q-14 3-24-13l-10-22"/><path fill="#e8b186" d="m16 61 13-1-7-7-4 14m65-6-13-1 7-7 4 14"/>';
 if(v.hairStyle==="braid")return '<path fill="'+v.hair+'" d="M29 23Q50 8 73 28l7 42c8 10 0 18-7 18-13-2-7-17-16-20L28 56z"/><path d="M73 57q9 5 3 11 11 5 3 12" fill="none" stroke="#a17756" stroke-width="3"/><path d="m73 80 12 2-6 7z" fill="#d4a56a"/>';
 if(v.hairStyle==="bun")return '<circle cx="67" cy="17" r="14" fill="'+v.hair+'"/><path d="M59 19q9-10 17 0" fill="none" stroke="#c49051" stroke-width="2"/><path d="M79 11l6 5-6 3" fill="#f1cd85"/>';
 return '';
}
function hairFront(v){
 const h=v.hair,s=v.hairStyle;
 if(s==="elder")return '<path fill="'+h+'" d="M27 30Q28 17 52 17q17 1 23 17l1 18-7-16c-8-4-12-12-20-10-12 2-12 9-20 13l-3 13z"/><path d="M30 48l-3 9m43-9 3 9" stroke="#eef0df" stroke-width="2.2"/><path d="M33 26q-14-3-18 6 30 10 70 0-8-11-20-8" fill="#b2a17a"/><path d="M29 25 35 10q17-7 34 0l8 15q-25 10-48 0" fill="#d0bd89"/><path d="M33 22q20 5 39-1l4 7q-24 9-46 0z" fill="#777755"/>';
 if(s==="straw")return '<path d="M27 29Q33 18 49 18t26 16l-3 23-8-17q-9-2-16-10-8 8-22 12l2 12z" fill="'+h+'"/><path d="M12 33q3-9 25-12l30 0q20 0 25 11-25 13-68 8z" fill="#d8b972"/><path d="m30 26 6-17q17-10 35 1l7 15q-21 12-48 1" fill="#e5c984"/><path d="M35 22q16 7 38-2l3 7q-22 8-44 0z" fill="#7f8870"/><path d="M18 33q18 8 36 3m7-1 24-4" fill="none" stroke="#f3d696" stroke-width="2"/>';
 if(s==="ribbons")return '<path d="M26 50l-4-16Q22 15 49 15t30 25l-5 13-6-19q-8 9-22 8l5-12q-10 15-25 12z" fill="'+h+'"/><path d="M33 22q10-5 21-3" fill="none" stroke="#b78356" stroke-width="2"/><path d="m23 29 11 7-12 4-2-7zm52 0-11 7 12 4 2-7z" fill="#e59a90"/><circle cx="26" cy="35" r="2.5" fill="#fff0b9"/><circle cx="74" cy="35" r="2.5" fill="#fff0b9"/>';
 if(s==="braid")return '<path d="M26 48l-3-11Q23 12 50 15t29 23l-6 15-8-22q-14 14-39 13z" fill="'+h+'"/><path d="M35 24q12-7 22-5M37 28q10-5 21-5" fill="none" stroke="#946b49" stroke-width="1.7"/><path fill="#d19d64" d="m67 26 4-5 4 5-5 5z"/><circle cx="72" cy="27" r="2" fill="#f7dbb2"/>';
 if(s==="scarf")return '<path d="M25 52l-1-19 10-9 5-10 9 6 11-8 18 13 1 23-8 4-4-16q-14 5-26-4-5 11-13 9z" fill="'+h+'"/><path d="M27 33q21-9 49-3l-1 9q-27-6-48 4z" fill="#d39b64"/><path d="M75 35l14 4-12 5" fill="#b98150"/>';
 return '<path d="M25 51l-3-13Q24 14 50 14t29 26l-6 13-9-20q-8 5-14 7l-13-12q-5 11-12 14z" fill="'+h+'"/><path d="M35 23q14-7 23 0" fill="none" stroke="#c18c57" stroke-width="2"/><path d="M67 19l13-5 2 9-11 3z" fill="#f3d17e"/>';
}
function face(v){
 const close=v.pose==="cheer"||v.name==="阿禾",elder=v.hairStyle==="elder";
 return '<g class="villager-face" stroke="'+stroke+'" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M31 37q-8-8-10 3-1 10 11 8m37-11q8-8 10 3 1 10-11 8" fill="'+v.skin+'"/><path d="M27 30Q28 18 50 18t23 16v16q-2 16-23 19-21-3-23-19z" fill="'+v.skin+'"/><path d="M35 31q5-5 11-1m8 0q6-4 11 1" fill="none" stroke="'+(elder?'#9e9f91':v.hair)+'" stroke-width="'+(elder?'2.5':'1.7')+'"/>'+
 (close?'<path d="M35 41q5-5 10 0m10 0q5-5 10 0" fill="none" stroke-width="1.9"/>':'<ellipse cx="40" cy="41" rx="2.05" ry="3.1" fill="'+stroke+'" stroke="none"/><ellipse cx="60" cy="41" rx="2.05" ry="3.1" fill="'+stroke+'" stroke="none"/><circle cx="40.5" cy="40" r=".6" fill="#fff5d8" stroke="none"/><circle cx="60.5" cy="40" r=".6" fill="#fff5d8" stroke="none"/>')+
 '<path d="m50 42-2 6h4" fill="none" opacity=".6"/><ellipse cx="34" cy="48" rx="5.3" ry="2.6" fill="#d98c77" stroke="none" opacity=".5"/><ellipse cx="66" cy="48" rx="5.3" ry="2.6" fill="#d98c77" stroke="none" opacity=".5"/>'+
 (elder?'<path d="M50 51q-6-6-13 0 6 4 13 1 7 3 13-1-7-6-13 0z" fill="#e8e4d6" stroke="#8b8a79"/><path d="M44 56q6 5 12 0" fill="none"/>':'<path d="M44 54q6 6 12 0" fill="none" stroke-width="1.7"/>')+
 (v.name==="阿织"?'<circle cx="72" cy="51" r="2.5" fill="#e6c58b" stroke="#8a6c45"/>':'')+'</g>';
}
function garment(v){
 const body='<path d="M32 66q2 14 1 23l-6 22 17 4 6-9 6 9 17-4-6-22q-1-8 1-23l-11-7H43z" fill="'+v.top+'"/><path d="M34 68 27 111l6 4 6-31m27-16 7 43-6 4-6-31" fill="'+v.dark+'" stroke="none" opacity=".36"/>';
 const neck='<path d="m40 61 10 9 10-9-5-4H45z" fill="'+v.skin+'"/>';
 if(v.outfit==="dress")return '<path d="m31 76 5 22-12 21q14 11 26 10 14 1 26-10L64 98l5-22-8-13H39z" fill="'+v.top+'"/><path d="m36 101-7 18q12 8 21 8l-4-26m18-2 8 20-13 6-4-25" fill="'+v.dark+'" stroke="none" opacity=".45"/>'+neck+'<path d="M39 68q3 8 11 10 8-2 11-10l-4-4-7 6-7-6z" fill="'+v.under+'"/><path d="M39 84h22l7 37q-17 7-36 0z" fill="'+v.under+'"/><path d="M37 88h26m-27 4h28M39 113q12 3 22 0" fill="none" stroke="'+v.dark+'" stroke-width="1.1" opacity=".65"/><path d="M44 96v12q6 5 12 0V96z" fill="'+v.top+'"/>';
 if(v.outfit==="apron")return body+neck+'<path d="M38 68 35 107q15 8 30 0l-3-39-7 1 2 8H43l2-8z" fill="'+v.under+'"/><path d="M37 86h26m-18 9h10v11q-5 3-10 0z" fill="none" stroke="#9d8b62"/><path d="M46 98h6" stroke="#9d8b62"/>';
 if(v.outfit==="vest")return body+neck+'<path d="M40 65 36 108l12 4 2-39 2 39 12-4-4-43-10 8z" fill="'+v.dark+'"/><path d="m40 67 8 10-7 8m19-18-8 10 7 8" fill="none" stroke="'+v.under+'" stroke-width="1.6"/><circle cx="50" cy="82" r="1.7" fill="#e5cc97"/><circle cx="50" cy="93" r="1.7" fill="#e5cc97"/><path d="M39 93h7m8 0h7" stroke="#ac9372"/>';
 if(v.outfit==="overalls")return body+neck+'<path d="m37 65 4 2v12h18V67l4-2 1 42H36z" fill="#7c9c82"/><path d="M42 85h16v13H42z" fill="#9fbc98"/><circle cx="41" cy="79" r="2" fill="#e5c887"/><circle cx="59" cy="79" r="2" fill="#e5c887"/><path d="M45 90h10" stroke="#738b68"/>';
 return body+neck+'<path d="m37 66 13 9 13-9-4-5-9 5-9-5z" fill="'+v.under+'"/><path d="M50 77v31" stroke="'+v.dark+'"/><path d="M57 84h9v11h-9z" fill="'+v.under+'" opacity=".48"/><circle cx="50" cy="83" r="1.4" fill="#ebd8a8"/><circle cx="50" cy="94" r="1.4" fill="#ebd8a8"/><path d="M34 103h32" stroke="'+v.dark+'"/>';
}
function arm(v,side,pose){
 let sh=side==="l"?31:69,dir=side==="l"?-1:1;
 let d=pose==="clap"? (side==="l"?"M31 71Q15 78 26 89l17-2-1-9-10 1 5-7z":"M69 71q16 7 5 18l-17-2 1-9 10 1-5-7z"):
 pose==="wave"||pose==="cheer"? (side==="l"?"M31 70Q18 76 14 62l-3-12 9-2 8 17 9 2z":"M69 70q13 6 17-8l3-12-9-2-8 17-9 2z"):
 pose==="basket"||pose==="greet"? (side==="l"?"M31 70q-11 8-11 21l17 10 5-9-12-9 7-10z":"M69 70q11 8 11 21l-17 10-5-9 12-9-7-10z"):
 (side==="l"?"M31 70q-12 10-13 35l10 1 6-24 3-10z":"M69 70q12 10 13 35l-10 1-6-24-3-10z");
 const xy=pose==="clap"?[side==="l"?43:57,83]:pose==="wave"||pose==="cheer"?[side==="l"?15:85,47]:pose==="basket"||pose==="greet"?[side==="l"?40:60,96]:[side==="l"?23:77,108];
 const cls=pose==="clap"?'v-arm v-clap-'+side:pose==="wave"?'v-arm v-wave-'+side:pose==="cheer"?'v-arm v-cheer-'+side:pose==="greet"?'v-arm v-greet-'+side:'v-arm';
 const thumb=xy[0]+dir*4;
 return '<g class="'+cls+'" style="--pivot:'+sh+'px 70px"><path d="'+d+'" fill="'+v.top+'"/><path d="M'+(xy[0]-4)+' '+(xy[1]-3)+'q1-5 4-5 4 0 5 4 3-1 3 2 0 5-8 8-5-2-4-9z" fill="'+v.skin+'"/><path d="m'+thumb+' '+(xy[1]-1)+' '+(-dir*2)+' 2" stroke="'+stroke+'" stroke-width=".75"/></g>';
}
function basket(){
 return '<g class="v-basket"><path d="M29 98q2-19 21-19t21 19" fill="none" stroke="#9a713d" stroke-width="4"/><path d="M27 94h46l-6 22H33z" fill="#d5b477" stroke="#795d39"/><path d="M29 99h42m-40 5h38m-37 6h35M36 95l3 20m7-20 1 21m8-21-1 21m9-21-3 20" fill="none" stroke="#a47f49" stroke-width="1.2"/><path d="M39 93l-5-11m11 11 3-17m5 17 5-12m6 13 4-11" stroke="#65855e" stroke-width="2.2"/><path d="M36 87q-7-6-9 0 4 6 9 0m16-5q4-7 7-6 3 4-7 6m8 5q6-7 11-4-1 7-11 4" fill="#9cb77a"/><g fill="#efc67b" stroke="#c28c4f" stroke-width=".75"><circle cx="34" cy="80" r="4"/><circle cx="49" cy="77" r="5"/><circle cx="58" cy="82" r="4"/><circle cx="69" cy="83" r="4"/></g><g fill="#e6a395" stroke="#bd796b" stroke-width=".65"><circle cx="41" cy="85" r="4.4"/><circle cx="63" cy="77" r="4.2"/></g><g fill="#fce8b6" stroke="none"><circle cx="34" cy="80" r="1.5"/><circle cx="49" cy="77" r="1.5"/><circle cx="58" cy="82" r="1.5"/><circle cx="69" cy="83" r="1.5"/><circle cx="41" cy="85" r="1.5"/><circle cx="63" cy="77" r="1.5"/></g></g>';
}
function villager(v,i){
 const legs='<path d="M35 109h13l-3 25H34zm17 0h13l1 25H55z" fill="'+v.pants+'"/><path d="M34 132h12l3 7-2 3H26q-1-7 8-10m21 0h12q9 4 8 10H53l-2-3z" fill="'+v.shoe+'"/><path d="M30 139h15m10 0h15" stroke="#e3c39a" stroke-width="1.15" opacity=".7"/>';
 const p1=v.pose==="wave"&&v.dir===1?"rest":v.pose,p2=v.pose==="wave"&&v.dir===-1?"rest":v.pose;
 const arms=arm(v,"l",p1)+arm(v,"r",p2);
 return '<span class="ending-resident" role="presentation" data-resident="'+esc(v.name)+'" style="--n:'+i+';--x:'+v.x+'%;--scale:'+v.scale+';--depth:'+v.depth+'px;--dx:'+(i<3?'-20px':'20px')+'"><svg aria-hidden="true" focusable="false" viewBox="0 0 100 150"><ellipse class="v-shadow" cx="50" cy="144" rx="28" ry="5" fill="#14292d" opacity=".42"/><g class="v-person" stroke="'+stroke+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+hairBack(v)+legs+arms+garment(v)+face(v)+hairFront(v)+(v.pose==="basket"?basket():"")+'</g></svg><small class="ending-resident-name">'+esc(v.name)+'</small></span>';
}

function markup(name){
 const player=esc(name||"庄园主");
 const buildings=plots.map(([id,x,y,w],i)=>'<span class="ending-building" style="--x:'+x+'%;--y:'+y+'%;--w:'+w+'%;--d:'+i*.22+'s"><img src="assets/town/'+id+'.webp" alt=""><i></i></span>').join("");
 const fireworks=bursts.map(([x,y,d,c])=>'<span class="ending-burst" style="--x:'+x+'%;--y:'+y+'%;--d:'+d+'s;--c:'+c+'">'+Array.from({length:16},(_,i)=>'<i style="--a:'+i*22.5+'deg;--r:'+(46+(i%4)*13)+'px"></i>').join("")+'</span>').join("");
 const residents=villagers.map(villager).join("");
 return '<div class="ending-v14"><div class="ending-top"><span>✦ &nbsp; SUNNY FARM · EPILOGUE</span><small>全建筑 · 全成就</small></div><div class="ending-grid"><div class="ending-scene" role="img" aria-label="六座建筑的灯光亮起，林伯、阿禾、小棠、阿织、阿牧和果果相聚在广场，挥手、鼓掌、捧花篮，烟花绽放"><div class="ending-landscape">'+buildings+'<div class="ending-night"></div><div class="ending-light-string">'+Array.from({length:13},(_,i)=>'<i style="--n:'+i+'"></i>').join("")+'</div><div class="ending-crowd">'+residents+'</div>'+fireworks+'</div><div class="ending-scene-caption"><small>晴野广场 · 丰收之夜</small><h2>属于你的晴野庆典</h2><p>今夜，整座小镇因你点亮。</p></div></div><article class="ending-letter"><div class="ending-trophy" aria-hidden="true"><svg viewBox="0 0 110 110" fill="none"><circle cx="55" cy="55" r="52" stroke="#b69256" stroke-dasharray="2 5"/><path d="M30 24h50v17c0 15-10 25-25 28-15-3-25-13-25-28z" fill="#dfb66b" stroke="#865b30" stroke-width="2"/><path d="M30 30H16v13c0 12 8 16 18 16M80 30h14v13c0 12-8 16-18 16" stroke="#d4ac60" stroke-width="5"/><path d="M55 67v19m-20 4h40" stroke="#c59749" stroke-width="7" stroke-linecap="round"/><path d="m55 29 4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1z" fill="#fff1c5"/></svg></div><span class="ending-kicker">永久纪念奖杯已解锁</span><h3>晴野之光</h3><div class="ending-letter-line"></div><h4>亲爱的 '+player+'：</h4><p>还记得初来晴野时，那片荒地和两只小鸡吗？如今，风车转动、商路通畅，花园里有蜂鸣，镇上也有了新的欢笑。</p><p><strong>你从一片荒地，建成了一个有温度的小镇。</strong></p><p>谢谢你，把日复一日的平凡，变成了晴野的故事。</p><div class="ending-sign">—— 村长林伯 &amp; 全体晴野居民</div></article></div><footer class="ending-actions"><span>故事不会结束，庄园的每一天仍在继续。</span><div><button type="button" id="ending-skip-v14">跳过动画</button><button type="button" id="ending-continue-v14" class="primary">查看经营手记 →</button></div></footer></div>';
}
function summaryMarkup(name,summary,C){
 if(!summary)return '<div class="ending-summary"><header><span>经营手记</span><h2>暂无可用无尽存档</h2></header><p>本次未找到自由农场的经营记录。</p><footer class="ending-summary-actions"><button type="button" id="ending-back-v14">返回庆典</button><button type="button" id="ending-finish-v14" class="primary">继续自由经营 →</button></footer></div>';
 const n=x=>Math.max(0,Number(x)||0).toLocaleString("zh-CN"),sum=o=>Object.values(o||{}).reduce((a,b)=>a+(Number(b)||0),0),j=summary.journey,legacy=j.legacy;
 const icon=(kind,key,fallback)=>typeof FarmArt!=="undefined"?FarmArt.markup(kind+":"+key,fallback):esc(fallback||"");
 const metric=(label,value,sub)=>'<div class="ending-metric"><small>'+label+'</small><strong>'+n(value)+'</strong><span>'+sub+'</span></div>';
 const animals=Object.entries(C.animals).map(([k,a])=>'<div class="ending-animal-row"><span class="ending-stat-name">'+icon("animal",k,a.icon)+'<b>'+esc(a.name)+'</b></span><span>'+n(j.raised[k])+'</span><span>'+n(summary.living[k])+'</span><span class="ending-loss">'+n(j.invaderLosses[k])+'</span></div>').join("");
 const items=Object.entries(C.items).map(([k,v])=>'<div class="ending-item-row"><span class="ending-stat-name">'+icon("item",k,v.icon)+'<b>'+esc(v.name)+'</b></span><strong>'+n(summary.collected[k])+'</strong></div>').join("");
 return '<div class="ending-summary"><header class="ending-summary-head"><span>✦ SUNNY FARM · 经营手记</span><h2>'+esc(name||"庄园主")+'的晴野旅程</h2><p>自由农场 · 第 '+n(summary.day)+' 天 · 截至庆典的经营记录</p></header><div class="ending-metrics">'+metric("累计饲养",sum(j.raised),legacy?"已确认，含升级时在园":"含初始动物")+metric("累计收获",sum(summary.collected),"件物品")+metric("入侵导致损失",sum(j.invaderLosses),legacy?"升级后记录":"野狼 / 胡蜂")+metric("货车送达",j.deliveries,legacy?"升级后记录":"成功送达次数")+'</div><div class="ending-summary-grid"><section class="ending-summary-panel"><h3>庄园里的伙伴</h3><div class="ending-animal-row ending-stat-head"><span>动物</span><span>累计饲养</span><span>现存</span><span>入侵损失</span></div>'+animals+'<div class="ending-detail-stats"><span>野狼袭击损失 <b>'+n(j.attackers.wolf)+'</b></span><span>胡蜂袭击损失 <b>'+n(j.attackers.hornet)+'</b></span><span>因饥饿离开 <b>'+n(sum(j.hungerLosses))+'</b></span><span>所有原因累计损失 <b>'+n(summary.lost)+'</b></span></div><h3>商路足迹</h3><div class="ending-detail-stats"><span>货车发车 <b>'+n(j.departures)+'</b> 次</span><span>成功送达 <b>'+n(j.deliveries)+'</b> 次</span><span>送达商品 <b>'+n(sum(summary.sold))+'</b> 件</span><span>累计售货收益 <b>'+n(summary.earned)+'</b> 金币</span><span>成功捕获入侵者 <b>'+n(summary.captured)+'</b> 只</span></div></section><section class="ending-summary-panel"><h3>累计获得物品 · '+n(sum(summary.collected))+' 件</h3><div class="ending-item-grid">'+items+'</div></section></div>'+(legacy?'<p class="ending-legacy-note">旧版存档提示：收获、总损失、售货与收益沿用已有的历史记录；按动物分类饲养、入侵损失及送货次数自本次升级开始统计，旧版本未记录的历史不计入。</p>':'<p class="ending-legacy-note">所有统计仅包含无尽模式，不混入闯关存档。纪念手记保存在你的本地存档中。</p>')+'<footer class="ending-summary-actions"><button type="button" id="ending-back-v14">‹ 返回庆典</button><button type="button" id="ending-finish-v14" class="primary">继续自由经营 →</button></footer></div>';
}
return {eligible,markup,summaryMarkup};
});