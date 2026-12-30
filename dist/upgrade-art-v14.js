/* Sunny Farm V1.4 - original, offline procedural equipment illustrations.
 * The asset key is derived from real saved levels. Wheel appearance is independent
 * from the vehicle body. Every SVG is cached by its exact level key. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.FarmUpgradeArt=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const cache=new Map();
const clamp=(x,max)=>Math.max(1,Math.min(max,Math.floor(Number(x)||1)));
const thresholds={well:[1,3,5,7],warehouse:[1,3,6,9,13],truck:[1,4,7,10],wheel:[1,3,6,9]};
const names={
 well:["石砌露天井","木棚辘轳井","石拱水井","高架蓄水井"],
 warehouse:["帆布背包","木制储物箱","田园储藏棚","砖木谷仓","大型仓储库"],
 truck:["农用三轮车","敞斗小货车","厢式货车","大型货车"],
 wheel:["木辐轮","抓地橡胶轮","强化合金轮","高速胎"]
};
function band(v,k){return thresholds[k].reduce((a,x,i)=>v>=x?i:a,0)}
function visualState(s){
 const well=clamp(s?.wellLevel,8),warehouse=clamp(s?.warehouseLevel,15),truck=clamp(s?.truckLevel,12),speed=clamp(s?.truckSpeed,10);
 return {well,warehouse,truck,speed,wellTier:band(well,"well"),warehouseTier:band(warehouse,"warehouse"),truckTier:band(truck,"truck"),wheelTier:band(speed,"wheel")};
}
const defs='<defs>'+
 '<linearGradient id="wood" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#e8c18a"/><stop offset=".5" stop-color="#b18353"/><stop offset="1" stop-color="#8b6041"/></linearGradient>'+
 '<linearGradient id="leather" x1=".05" y1="0" x2=".8" y2="1"><stop stop-color="#deb987"/><stop offset=".6" stop-color="#b98757"/><stop offset="1" stop-color="#805238"/></linearGradient>'+
 '<linearGradient id="canvas" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#e6d3a2"/><stop offset=".55" stop-color="#c6ab75"/><stop offset="1" stop-color="#967c55"/></linearGradient>'+
 '<linearGradient id="wall" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#f2dfb5"/><stop offset=".58" stop-color="#dfbe8c"/><stop offset="1" stop-color="#b59266"/></linearGradient>'+
 '<linearGradient id="stone" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#d5d0b2"/><stop offset=".55" stop-color="#b4ad92"/><stop offset="1" stop-color="#8e8d72"/></linearGradient>'+
 '<linearGradient id="roof" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#daa16b"/><stop offset=".58" stop-color="#ba7850"/><stop offset="1" stop-color="#87543a"/></linearGradient>'+
 '<linearGradient id="green" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#becb89"/><stop offset=".55" stop-color="#83a46e"/><stop offset="1" stop-color="#537556"/></linearGradient>'+
 '<linearGradient id="steel" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#dfe2d2"/><stop offset=".55" stop-color="#b1bbac"/><stop offset="1" stop-color="#788e8c"/></linearGradient>'+
 '<linearGradient id="glass" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#dbeccf"/><stop offset=".5" stop-color="#a6d1c9"/><stop offset="1" stop-color="#608e92"/></linearGradient>'+
 '<linearGradient id="water" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#a9d8d8"/><stop offset=".5" stop-color="#629dad"/><stop offset="1" stop-color="#446e83"/></linearGradient>'+
 '<radialGradient id="sh"><stop stop-color="#493c29" stop-opacity=".33"/><stop offset="1" stop-color="#493c29" stop-opacity="0"/></radialGradient></defs>';
const path=(d,fill,stroke="#705a3c",w=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const line=(d,color="#8c6c47",w=2,extra="")=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" '+extra+'/>';
const ellipse=(cx,cy,rx,ry,fill,stroke="none",w=1)=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const rect=(x,y,w,h,fill,stroke="#705a3c",r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
const circle=(x,y,r,fill,stroke="#705a3c",w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const svg=(body,w=240,h=180)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+defs+'<g stroke-linecap="round" stroke-linejoin="round">'+body+'</g></svg>';
const shadow=(x=120,y=161,w=101,h=15)=>ellipse(x,y,w,h,"url(#sh)");
function bucket(x,y){
 return '<g transform="translate('+x+' '+y+')">'+line("M-9 2q9-17 18 0","#6d6048",2.7)+path("M-14 0 -10 25Q0 29 10 25l4-25Z","url(#wood)")+ellipse(0,0,14,4,"url(#water)","#72664b",1.5)+line("M-11 10H11M-10 20H10","#6e786e",3)+line("M-4 5v18M4 5v18","#a67a46",1.4)+'</g>';
}
function ring(cx,cy,r){
 const x=cx-r,y=cy;
 return path('M'+x+' '+y+'q'+r+' -22 '+r*2+' 0v22q-'+r+' 26 -'+r*2+' 0Z',"url(#stone)","#77755c",2.5)+
 line('M'+(x+1)+' '+(y+10)+'q'+r+' 25 '+(r*2-2)+' 0M'+(x+3)+' '+(y+20)+'q'+(r-2)+' 22 '+(r*2-6)+' 0',"#8c896c",2)+
 Array.from({length:5},(_,i)=>line('M'+(x+14+i*(r*2-28)/4)+' '+(y+12+(2-Math.abs(i-2))*2)+'v12',"#827c63",1.5)).join("")+
 ellipse(cx,cy,r,23,"url(#stone)","#747258",2.5)+ellipse(cx,cy,r*.77,16,"#626f5a","#747258",2)+ellipse(cx,cy+4,r*.65,11,"url(#water)")+
 line('M'+(cx-r*.45)+' '+(cy+4)+'q'+r*.25+' -6 '+r*.5+' -2m8 6 10-2',"#d0ede3",2.2);
}
function wellArt(l){
 const t=band(l,"well"),delta=l-thresholds.well[t];
 let b=shadow(120,164,96,14);
 if(t===0){
   b+=ring(115,129,68)+path("M35 129V61h13v69Z","url(#wood)")+
   path("M175 129V61h13v69Z","url(#wood)")+path("M40 68h142v10H40Z","url(#wood)")+rect(104,64,23,16,"url(#wood)")+
   line("M116 77v47","#ba9960",3.3)+line("M185 72h13v17l12 1","#785538",4)+circle(211,90,4,"#cda565")+bucket(116,119);
   if(delta)b+=path("M30 149l42-8 18 14-42 10Z","url(#wood)")+
     line("M43 147l17 14m-3-17 17 14","#7d613d",1.5)+path("M181 147l18-12 8 9-12 19Z","url(#stone)");
 }else if(t===1){
   b+=ring(115,132,70)+path("M39 132V57l12-3v81ZM179 132V57l12-3v81Z","url(#wood)")+
   path("M24 61 87 17l48 0 74 46-23 13-76-40-67 41Z","url(#roof)","#805239",3.3)+
   path("M87 17 135 17 209 63l-23 13-76-40Z","#b87b50","#875b3d",2)+line("M40 63 108 31 183 70M57 53l77-25m-54 54 35-16 52 15","#f0b87e",3.4)+
   path("M44 70l63-33 77 35Z","url(#wall)")+
   line("M68 67V58M91 67V45M116 67V42M141 68V53","#977147",3)+rect(53,76,123,9,"url(#wood)")+rect(101,73,30,15,"url(#wood)")+
   line("M115 86v39","#c5aa6c",3)+bucket(115,120)+line("M181 80h12v17l11 2","#76583b",4)+circle(205,99,4,"#c49c5b");
   if(delta)b+=path("M24 151h192l-10 11H35Z","url(#stone)")+rect(154,111,18,21,"url(#wood)")+
    line("M157 118h12m-9-2v12","#7b5e3b",1.7);
 }else if(t===2){
   b+=path("M27 150h186l-7 15H34Z","url(#stone)")+ring(116,130,73)+
   path("M26 135V65Q28 54 44 54h12v83Z","url(#stone)","#7c7760",2.7)+path("M177 137V54h13q15 1 19 12v69Z","url(#stone)","#7c7760",2.7)+
   line("M28 81h27m-27 21h27m-27 22h27m124-43h28m-28 21h28m-28 22h28","#8e896d",2.4)+
   path("M30 69Q58 12 116 12t91 57l-22 4Q165 27 116 27T51 73Z","url(#green)","#5d7555",3.1)+
   path("M41 61Q79 5 116 5t81 56l-21 5q-27-38-60-38T59 66Z","url(#green)","#617956",2.5)+
   line("M51 52q70-58 131 0M76 30 65 55m28-39-8 30m31-34v31m25-29 7 29m22-12 9 26","#d1d69a",2.6)+
   rect(58,77,115,12,"url(#wood)")+rect(100,73,30,18,"url(#steel)","#696f65")+
   line("M116 88v33","#bfad76",3.2)+bucket(116,117)+line("M169 84h13v13l11 4","#745c42",4)+circle(194,101,4,"#dbb673");
   if(delta)b+=path("M69 16l12-5 35-7 29 8-14 13-47 1Z","url(#steel)","#728479",1.9)+
    line("M82 17h50","#f3ecd1",2.4)+circle(116,19,5,"#efca78");
 }else{
   b+=path("M19 153h203l-11 12H30Z","url(#stone)")+ring(84,134,61)+
   path("M143 136 159 66h15l-14 83h-16ZM195 66h13l12 85h-17Z","url(#wood)","#725a40",2.4)+
   line("M154 132l49-51m-45 0 51 51","#7b5b3e",6)+
   path("M139 38q39-16 82 0v40q-41 20-82 0Z","url(#steel)","#6a7c75",2.7)+
   ellipse(180,38,41,15,"url(#steel)","#6e8077",2.7)+
   path("M139 37 180 13 222 37q-42 17-83 0Z","url(#green)","#5a7658",3)+line("M151 34l29-15 29 14","#d8e4ac",3)+
   line("M141 53q40 16 78 0m-79 18q40 16 78 0","#6b8177",3)+line("M151 48v21m12-18v23m14-21v25m15-25v23m14-25v21","#a1aa98",1.5)+
   path("M153 81V107q-9 4-35 4h-10v12H96v-17h23q18 0 20-7V81Z","url(#steel)","#658281",2.8)+
   line("M112 121q-5 8-3 14","#9cd4d9",4)+ellipse(100,137,13,3,"#d8f0df")+
   path("M33 133V83h12v50ZM119 133V83h12v50Z","url(#wood)")+
   path("M21 90l35-29 44 0 42 32-19 7-44-22-43 22Z","url(#roof)","#7e5238",3)+line("M30 89 79 69 128 91","#efc08b",3)+bucket(76,124);
   if(delta)b+=rect(171,47,29,23,"url(#green)","#5e7d59",3)+line("M178 60l6 6 10-14","#f3edb2",3.2)+
    path("M180 13l-5-10 9 3 5 5Z","#e1bd63","#906b3e",1.5);
 }
 return svg(b,240,180);
}
function crate(x,y,w,h){return '<g transform="translate('+x+' '+y+')">'+path("M0 0l"+w+" 0v"+h+"H0Z","url(#wood)")+
 line("M2 3 "+(w-2)+" "+(h-3)+"M"+(w-2)+" 3 2 "+(h-3),"#e4bf87",3)+
 line("M1 "+h/2+"h"+(w-2),"#94704c",1.4)+'</g>'}
function windowBox(x,y,w=30,h=23){return rect(x,y,w,h,"url(#wood)","#75543a",2)+rect(x+3,y+3,w-6,h-6,"url(#glass)","#c5b185",1)+line("M"+(x+w/2)+" "+(y+4)+"v"+(h-8)+"m-"+(w/2-4)+" -"+(h-8)/2+"h"+(w-8),"#826b4a",2)+line("M"+(x+5)+" "+(y+6)+"l"+(w/4)+" 0-"+(w/4)+" 7","#f0efcf",1.7)}
function barnDoor(x,y,w,h){return rect(x,y,w,h,"url(#wood)","#745439",3)+
 line("M"+(x+w/2)+" "+(y+3)+"v"+(h-6)+"m-"+(w/2-4)+" -"+(h*.4)+"h"+(w-8),"#745339",3)+
 line("M"+(x+5)+" "+(y+7)+"l"+(w-10)+" "+(h-14)+"m0 -"+(h-14)+"l-"+(w-10)+" "+(h-14),"#e1b780",3.5)+
 circle(x+w/2-5,y+h*.55,2.5,"#dfca8a")+
 circle(x+w/2+5,y+h*.55,2.5,"#dfca8a")}
function warehouseArt(l){
 const t=band(l,"warehouse"),d=l-thresholds.warehouse[t];
 let b=shadow(119,164,99,14);
 if(t===0){
  b+=path("M70 46q-21-3-28 22l-4 58q2 20 21 20l9-8 0-50 15-14Z","url(#leather)")+
  path("M170 47q25-6 32 20l3 56q-1 18-19 22l-13-8 1-54-17-11Z","url(#leather)")+
  line("M99 36q-1-16 20-16t22 16","#826044",7)+line("M102 35q0-10 17-10t18 10","#e4c093",2.7)+
  path("M68 54q1-21 30-21h43q28 0 30 21l13 83q2 18-18 25h-91q-19-4-17-20Z","url(#canvas)","#856744",3)+
  path("M64 61q12-24 39-24h33q29 2 42 24l-9 27q-45 8-95 0Z","url(#leather)","#805d3e",2.8)+
  path("M72 114q47-12 94 0l-3 36q-42 11-88 0Z","url(#canvas)")+
  line("M82 122q36-9 76 0M81 146h76","#8d704d",1.7,"stroke-dasharray='4 3'")+
  rect(87,53,13,48,"url(#leather)")+rect(141,53,13,48,"url(#leather)")+
  rect(85,83,17,16,"#d6be7e","#785b3a",3)+rect(139,83,17,16,"#d6be7e","#785b3a",3)+line("M87 91h12m42 0h12","#876b3d",2.3);
  if(d)b+=rect(115,113,17,20,"url(#leather)")+circle(123,127,3,"#e8ce8e");
 }else if(t===1){
  b+=path("M37 88l35-29h118l25 29-26 56H37Z","url(#wood)")+
  path("M36 85q-1-36 32-36h100q39 1 45 36l-23 22H37Z","url(#wood)","#815b3b",3)+
  path("M169 49q27 5 44 36l-23 21-4-37Z","#946742")+
  path("M37 85h150v67H37Z","url(#wood)","#775338",3)+path("M187 106l26-21v65l-26 9Z","#90623e")+
  line("M42 101h140m-140 18h140m-140 18h140M191 120l19-13m-19 32 19-11","#a4794c",2)+
  rect(48,64,12,90,"url(#steel)","#777a65")+rect(163,64,12,91,"url(#steel)","#777a65")+
  rect(94,90,32,29,"url(#steel)","#777a65",4)+circle(110,102,4,"#715c40")+
  line("M110 105v8","#715c40",3);
  for(let i=0;i<=d;i++)b+=circle(54,81+i*19,2.6,"#eae6c8","#777a65",1.2)+circle(169,81+i*19,2.6,"#eae6c8","#777a65",1.2);
  if(d>0)b+=crate(18,129,31,25);
 }else if(t===2){
  b+=path("M27 155h192l-14 11H36Z","url(#stone)")+
  path("M43 75 166 59 201 83v73l-153 5Z","url(#wall)","#896b49",2.7)+path("M166 59l35 24v73l-37 4Z","#b38c60")+
  path("M30 76 96 21l54 2 65 62-41 0-78-40-49 43Z","url(#green)","#5a7354",3)+
  path("M96 21l54 2 65 62-41 0-78-40Z","#789766","#5b7655",2)+line("M43 76 96 32 177 77M112 39l37-10m-15 23 40-9m-18 22 41-8","#bed092",2.8)+
  path("M50 85l46-40 70 36Z","url(#wall)")+
  line("M53 93v62m21-62v63m74-68v67m22-67v66m-117-44h111","#b6966d",1.5)+barnDoor(83,99,54,60)+windowBox(50,105,27,25);
  for(let i=0;i<=d;i++)b+=crate(172+i*11,132-i*6,23,21);
  if(d>=2)b+=rect(87,73,44,17,"url(#green)","#7b875f",3)+line("M97 81h24","#f4edbb",3);
 }else if(t===3){
  b+=path("M20 148h204l-12 17H31Z","url(#stone)")+
  path("M29 85 156 59 214 84v72H30Z","url(#wall)","#816744",3)+
  path("M156 59 214 84v72l-40 6Z","#a98765")+
  path("M12 86 39 40 108 18l66 29 46 40-44 0-67-47-72 42Z","url(#roof)","#7c4c36",3)+
  path("M108 18l66 29 46 40-44 0-67-47Z","#b77751","#875739")+
  line("M21 80l22-37 65-19 66 29 29 26M73 50l64-7m-44 22 63-9m-43 20 62-9","#e6ad78",3)+
  path("M39 85 108 40 176 85Z","url(#wall)")+path("M34 126h140v36H34Z","url(#stone)","#978d73",2)+
  line("M35 137h137m-137 12h137m-119-22v10m25 0v12m27-22v10m24 0v12m25-22v10","#9c8c72",1.5)+
  barnDoor(80,99,66,63)+windowBox(44,98,29,24)+windowBox(181,104,24,24)+
  rect(93,63,29,20,"url(#wood)")+line("M98 68h18m-18 5h18m-18 5h18","#efcea0",1.5);
  for(let i=0;i<=d;i++)b+=crate(15+13*i,137-5*(i%2),22,19);
  if(d>=2)b+=rect(76,87,75,8,"url(#steel)","#858a72",2);
 }else{
  b+=path("M12 146h218l-9 20H22Z","url(#stone)")+
  path("M27 71 157 53 223 76v82H25Z","url(#wall)","#716a4c",3)+path("M157 53l66 23v82l-61 5Z","#b59871")+
  path("M14 71 54 28l95-11 80 60-66-2-79-38-47 48Z","url(#green)","#567154",3)+
  path("M54 28 149 17l80 60-66-2-79-38Z","#8aa576","#567154",2)+line("M29 71 58 34 145 24l71 48M95 42l74-10m-57 24 76-10m-57 21 73-8","#c0d6a2",2.9)+
  path("M37 84l47-47 79 38Z","url(#wall)")+
  path("M28 126h135v37H28Z","url(#stone)","#8f8d76",2.5)+
  line("M30 136h132m-132 13h132m-110-21v10m25 1v10m23-21v10m26 1v10","#777c68",1.7)+
  rect(45,95,68,67,"url(#steel)","#728077",3)+line("M50 105h58m-58 10h58m-58 10h58m-58 10h58m-58 10h58m-58 10h58","#8c9a91",2)+windowBox(122,104,33,27)+windowBox(179,97,31,30)+
  rect(51,78,62,14,"url(#green)","#5c7555",3)+line("M62 85h39","#e4e9b2",3)+
  rect(179,132,32,26,"url(#wood)")+
  line("M184 138l21 15m0-15-21 15","#edc895",2.7);
  for(let i=0;i<=d;i++)b+=crate(14+i*10,137-i*4,25,21);
  b+=path("M189 33V15h7v17Z","url(#steel)")+
  (d>=2?path("M196 16q-8-10-15 0 12-4 15 0Z","#e0c47d","#8c794b",1.5):"");
 }
 return svg(b,240,180);
}
// Four tire looks and speed-dependent tread details. Body geometry is not read from speed.
function wheel(cx,cy,r,speed){
 const t=band(speed,"wheel"), spokes= t===0?6:t===1?8:t===2?5:7;
 const tire=["#666052","#4e544d","#424b47","#394343"][t],side=["#b18b5a","#90947e","#b6c6b9","#d1b96b"][t];
 const hub=["url(#wood)","url(#steel)","url(#steel)","#e0c981"][t];
 let g=circle(cx,cy,r,tire,"#514e3d",2.5)+circle(cx,cy,r*.77,side,"#78775f",1.5);
 if(t!==0){
  const n=8+speed;
  for(let i=0;i<n;i++){const a=i*360/n;g+='<path d="M'+(cx-r*.12)+' '+(cy-r*.91)+'l'+(r*.24)+' '+(r*.13)+'" transform="rotate('+a+' '+cx+' '+cy+')" stroke="'+(t===3?"#76827b":"#7c8172")+'" stroke-width="1.6" fill="none"/>'}
 }
 g+=circle(cx,cy,r*.51,hub,"#706d55",1.5);
 for(let i=0;i<spokes;i++){
  const a=i*360/spokes;
  g+='<path d="M'+cx+' '+(cy-r*.15)+'v-'+(r*.37)+'" transform="rotate('+a+' '+cx+' '+cy+')" stroke="'+(t===0?"#87623d":t===3?"#8e7c46":"#7a8a80")+'" stroke-width="'+(t===2?2.6:1.9)+'" fill="none"/>';
 }
 g+=circle(cx,cy,r*.19,t===3?"#f9df8b":"#d7ccaa","#786d4e",1.2);
 if(t===0&&speed===2)g+=circle(cx,cy,r*.63,"none","#deb77e",1.6);
 return g;
}
function truckArt(level,speed){
 const b=band(level,"truck"),d=level-thresholds.truck[b];
 let g=shadow(123,123,111,9),wheels=[];
 if(b===0){
  // A true three-wheeler silhouette: two rear wheels (one seen beyond the cargo),
  // one front wheel, fork, handlebars and open rider position.
  g+=wheel(76,98,17,speed)+path("M18 85h143l24 13-8 10H20Z","url(#green)","#536d4e",3)+
  path("M20 50h110l16 41H19Z","url(#wood)","#815a3c",2.5)+
  path("M20 50l13-10h108l-11 10Z","#dfb981","#947044",2)+
  path("M130 50l11-10 18 40-13 11Z","#997048")+
  line("M21 64h114m-114 13h119M30 52v35m38-35v35m42-35v35","#997149",2)+
  rect(137,71,35,20,"url(#green)","#536d4e",4)+
  routeTrike(159,84);
  wheels=[[52,106,18],[199,106,20]];
 }else if(b===1){
  g+=path("M13 64h136l14 31H13Z","url(#wood)","#805b3c",2.8)+
  path("M15 57h134v9H15Z","url(#wood)")+line("M20 74h131m-130 12h133M27 65v29m37-29v29m37-29v29","#8d6945",2)+
  path("M148 94V39l23-13h31l21 41v30Z","url(#green)","#526f50",3)+
  path("M172 33h27l14 30h-43Z","url(#glass)","#688885",2.3)+line("M177 38h14l-10 16","#e9f1d2",2.3)+
  rect(171,68,39,24,"url(#green)","#62805a",2)+line("M175 76v15m28-16h-8","#4b684c",2.2)+
  rect(211,78,14,12,"#e5c47d","#82764f",3)+rect(12,97,213,9,"url(#steel)","#777e6e",2);
  wheels=[[48,106,20],[191,106,20]];
 }else if(b===2){
  g+=path("M14 22h148v76H14Z","url(#wall)","#816745",2.8)+path("M14 22l14-8h148l-14 8Z","#f0d7a0")+
  path("M162 22l14-8v77l-14 7Z","#b09772")+
  line("M22 31h132m-132 57h132M23 35v50m35-50v50m30-50v50m36-50v50m30-50v50","#b99a73",1.8)+
  rect(24,45,128,22,"url(#green)","#78946c",2)+line("M38 55h99","#e4ebbc",2.5)+
  path("M169 94V44l20-10h21l21 38v24Z","url(#green)","#547151",3)+
  path("M189 41h19l13 29h-34Z","url(#glass)","#63837c",2.3)+line("M192 45h11l-10 15","#e8efd2",2.2)+
  rect(188,75,33,20,"url(#green)","#547151",2)+line("M212 80h-7","#4b684c",2.2)+rect(222,82,12,10,"#e5c47d","#82764f",3)+rect(12,96,220,10,"url(#steel)","#777e6e",2);
  wheels=[[48,106,20],[197,106,20]];
 }else{
  g+=path("M9 16h149v84H9Z","url(#steel)","#6d7970",3)+path("M9 16l16-9h146l-13 9Z","#d6dacc")+
  path("M158 16l13-9v83l-13 10Z","#899a90")+
  line("M18 24h132m-132 67h132M24 28v57m27-57v57m26-57v57m26-57v57m25-57v57","#a0b4a6",2)+
  rect(17,42,132,21,"url(#green)","#6d8a64",2)+line("M35 53h98","#e4ebbc",3)+
  path("M166 98V33l23-11 28 3 17 40v32Z","url(#green)","#52704f",3.3)+
  path("M190 31h22l13 35h-38Z","url(#glass)","#63837c",2.3)+line("M194 37h13l-11 18","#e8efd2",2.7)+
  rect(188,73,37,21,"url(#green)","#547151",2)+line("M216 80h-9","#4b684c",2.3)+
  rect(226,80,12,12,"#e5c47d","#82764f",3)+rect(7,96,230,11,"url(#steel)","#777e6e",2);
  g+=rect(164,37,13,15,"url(#steel)","#7e8d80",3);
  wheels=[[39,106,18],[85,106,18],[201,106,20]];
 }
 // Capacity detail stays on the cargo/body, independent of all wheel upgrades.
 for(let i=0;i<d;i++){
  if(b===0)g+=crate(28+i*25,33-i*3,27,20);
  else if(b===1)g+=crate(25+i*32,38-i*3,30,26);
  else g+=circle(28+i*16,49,3.1,"#e5d69c","#657d5e",1.3);
 }
 for(const args of wheels)g+=wheel(...args,speed);
 return svg(g,240,132);
}
function routeTrike(x,y){
 return '<g>'+rect(x-14,y-20,25,9,"url(#leather)","#775237",4)+line("M"+x+" "+(y-11)+"v12","#6c684e",3.8)+
 path("M162 83l18-19 21 38h-12l-15-19Z","url(#green)","#536d4e",3)+
 line("M185 64l-7-20 11-7h14","#777a67",5)+
 line("M187 66l12 38","#6f8178",6)+line("M199 83q17-1 22 13","#6b8e64",6)+
 circle(190,54,5,"#efce81","#8b8058",1.7)+line("M179 43h-13","#61553d",4.4)+'</g>';
}
function imageSVG(kind,v,speed){
 const key=kind+":"+v+(kind==="truck"?":"+speed:"");
 if(!cache.has(key)){
  const s=kind==="well"?wellArt(v):kind==="warehouse"?warehouseArt(v):truckArt(v,speed);
  cache.set(key,"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s));
 }
 return cache.get(key);
}
function setImage(el,kind,key,url,label){
 if(!el)return;
 if(el.dataset.upgradeArtKey!==key){
  el.dataset.upgradeArtKey=key;el.src=url;
  el.dataset.upgradeArtKind=kind;
  el.title=label;
  if(kind!=="warehouse")el.alt=label;
 }
}
function update(state,doc){
 doc=doc||((typeof document!=="undefined")?document:null);
 if(!doc||!state)return;
 const v=visualState(state);
 const well=doc.querySelector(".well-art"),warehouse=doc.querySelector(".warehouse-art"),truck=doc.querySelector("#truck img");
 const wt=names.well[v.wellTier]+" · Lv."+v.well;
 const st=names.warehouse[v.warehouseTier]+" · Lv."+v.warehouse;
 const tt=names.truck[v.truckTier]+" · "+names.wheel[v.wheelTier]+" · 容量Lv."+v.truck+" / 速度Lv."+v.speed;
 setImage(well,"well","well:"+v.well,imageSVG("well",v.well),wt);
 setImage(warehouse,"warehouse","warehouse:"+v.warehouse,imageSVG("warehouse",v.warehouse),st);
 setImage(truck,"truck","truck:"+v.truck+":"+v.speed,imageSVG("truck",v.truck,v.speed),tt);
 // Town inventory is created dynamically; the shared warehouse uses the same level artwork.
 const header=doc.querySelector(".town-inventory-head");
 if(header){
  let img=header.querySelector(".town-upgrade-warehouse-art");
  if(!img){img=doc.createElement("img");img.className="town-upgrade-warehouse-art";img.alt="";header.insertBefore(img,header.firstChild);}
  setImage(img,"warehouse","warehouse:"+v.warehouse,imageSVG("warehouse",v.warehouse),st);
 }
}
return {update,visualState,imageSVG};
});