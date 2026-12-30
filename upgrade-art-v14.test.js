const assert=require("node:assert/strict"),test=require("node:test"),A=require("./dist/upgrade-art-v14");
test("every equipment upgrade produces a unique deterministic original SVG",()=>{
 for(const [k,max] of [["well",8],["warehouse",15]]){
  const s=Array.from({length:max},(_,i)=>A.imageSVG(k,i+1));
  assert.equal(new Set(s).size,max);
  for(let i=0;i<max;i++){assert.match(decodeURIComponent(s[i].slice(33)),/<svg xmlns=/);assert.equal(s[i],A.imageSVG(k,i+1));}
 }
 const trucks=[];for(let l=1;l<=12;l++)for(let speed=1;speed<=10;speed++)trucks.push(A.imageSVG("truck",l,speed));assert.equal(new Set(trucks).size,120);
});
test("capacity and wheels progress independently",()=>{
 for(let cap=1;cap<=12;cap++)for(let speed=1;speed<=10;speed++){
  const v=A.visualState({truckLevel:cap,truckSpeed:speed});
  assert.equal(v.truckTier,Math.floor((cap-1)/3));
  assert.equal(v.wheelTier,speed>=9?3:speed>=6?2:speed>=3?1:0);
  assert.equal(v.truck,cap);assert.equal(v.speed,speed);
 }
 assert.equal(A.visualState({warehouseLevel:1}).warehouseTier,0);
 assert.equal(A.visualState({warehouseLevel:15}).warehouseTier,4);
});
test("legacy/malformed levels fall back and normalize",()=>{
 assert.deepEqual(A.visualState({}),A.visualState({wellLevel:1,warehouseLevel:1,truckLevel:1,truckSpeed:1}));
 assert.equal(A.visualState({wellLevel:100}).well,8);
 assert.equal(A.visualState({warehouseLevel:-1}).warehouse,1);
});
test("stable DOM nodes only replace image URI on changed levels",()=>{
 const make=()=>({dataset:{},srcWrites:0,set src(v){this.srcWrites++;this.uri=v},get src(){return this.uri}});
 const well=make(),storage=make(),truck=make(),town=make();const header={querySelector:()=>town},doc={querySelector:q=>({".well-art":well,".warehouse-art":storage,"#truck img":truck,".town-inventory-head":header}[q])};
 const state={wellLevel:1,warehouseLevel:1,truckLevel:1,truckSpeed:1};A.update(state,doc);A.update(state,doc);
 assert.deepEqual([well,storage,truck,town].map(x=>x.srcWrites),[1,1,1,1]);
 state.truckSpeed=2;A.update(state,doc);assert.deepEqual([well,storage,truck,town].map(x=>x.srcWrites),[1,1,2,1]);
 state.warehouseLevel=2;A.update(state,doc);assert.deepEqual([well,storage,truck,town].map(x=>x.srcWrites),[1,2,2,2]);
});
