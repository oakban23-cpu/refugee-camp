'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas'),C=require('../../commander');
const root=path.join(__dirname,'../..');
async function run(){
 const src=require('../../page').pageBytes(path.join(root,'public/index.html')).toString();
 const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
 const [a,b,terrain]=await Promise.all(['eras-a','eras-b','valley'].map(k=>loadImage(path.join(root,'public/camp-'+k+'.webp'))));
 const sprites=vm.runInNewContext('('+require('../../camp-evolution').cityView.toString()+')(C)',{C,Image:class{
  set src(v){this.im=v.includes('-a.')?a:b}get naturalWidth(){return this.im.width}get complete(){return true}decode(){return Promise.resolve()}
 }});
 await new Promise(r=>sprites.load(r));
 const city={...sprites,draw:(g,...args)=>sprites.draw({drawImage:(img,...r)=>g.drawImage(img.im,...r)},...args)};
 const base=createCanvas(1254,1254),fx=createCanvas(1000,1000),info={},hint={},land={style:{},querySelectorAll:()=>[base,fx]};
 const box={clientWidth:390,clientHeight:700,contains:()=>true,setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:390,height:700})};
 const town={isConnected:true,querySelector:k=>({'.townLand':land,'.townInfo':info,'.townHint':hint,'.townWindow':box}[k])};
 let frame;
 const x={hqNow:()=>Date.now(),Commander:C,city,HeroCamp:{},me:{gold:60000},g:null,curMap:1,document:{createElement:()=>town},$:()=>({appendChild(){}}),ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame:f=>frame=f,hqActive:()=>true,LOWQ:false,campMotion:{matches:false}};
 const end=src.indexOf('g.restore()}',src.indexOf("}else{g.fillStyle='#1a120c';g.fillRect(1,hy-.5",src.indexOf('function campFolk(')));
 vm.runInNewContext(require('../../camp-town').source()+slice('function ruinFx(','function hqReplay(')+slice('function campWalk(','\n}')+'\n}\n'+src.slice(src.indexOf('function campFolk('),end+12),x);
 const demo=C.clean({camp:{levels:[10,3,4,2,4,2,2,1,3,4],people:{count:10,wood:8*C.hour,stone:4*C.hour},work:[{qty:2},{qty:3},{qty:4}],farmAt:Date.now(),reserve:6,wood:100,stone:90}});
 const btn=(op,label,id)=>'<button data-action="'+op+'" data-id="'+id+'">'+label+'</button>';
 x.campTown(demo,btn,'');frame(6600);
 const plots=[...town.innerHTML.matchAll(/data-plot="(\d+)" style="left:([\d.]+)%;top:([\d.]+)%/g)];
 assert.equal(plots.length,10);
 const tap=dataset=>town.onclick({detail:1,target:{closest:()=>({dataset})}});
 assert.equal((town.innerHTML.match(/data-yield=/g)||[]).length,4);
 tap({yield:'8'});assert.match(info.innerHTML,/data-action="harvest"/);assert.match(info.innerHTML,/data-action="collectWork"/);
 assert.match(info.innerHTML,/ไม้ \+8 · หิน \+5/);assert.match(info.innerHTML,/ไม้ \+12 · หิน \+6/);
 tap({yield:'0'});assert.match(info.innerHTML,/data-action="villageTake"/);
 for(let i=0;i<10;i++){
  tap({plot:String(i)});assert.ok(info.innerHTML.includes(C.buildings[i]));
  if(i===1)assert.match(info.innerHTML,/จ้างฮีโร่/);
  if(i===8)assert.match(info.innerHTML,/เก็บ 6 มัด/);
  tap({local:'hide'});assert.ok(info.hidden)
 }
 const camera=x.HeroCamp.townCam;
 tap({local:'in'});assert.equal(camera.z,1.25);
 const point=(id,X)=>({pointerId:id,clientX:X,clientY:120,button:0});
 box.onpointerdown(point(1,170));box.onpointermove(point(1,90));box.onpointerup(point(1,90));assert.ok(camera.x>.5);
 tap({plot:'1'});assert.ok(info.hidden);
 box.onpointerdown(point(1,50));box.onpointerdown(point(2,100));box.onpointermove(point(2,150));assert.equal(camera.z,2.5);
 box.onpointerup(point(1,50));box.onpointerup(point(2,150));
 box.clientWidth=1024;box.clientHeight=670;box.onwheel({deltaY:2000,clientX:150,clientY:240,preventDefault(){}});assert.equal(camera.z,1);
 if(process.env.CAMP_PREVIEW){
  const pic=createCanvas(1000,1000),p=pic.getContext('2d');
  for(const im of [terrain,base,fx])p.drawImage(im,0,0,1000,1000);
  p.font='bold 17px "Noto Sans Thai", "DejaVu Sans"';p.textAlign='center';p.textBaseline='middle';
  for(const [,i,u,v] of plots){
   const label=C.buildings[i]+' '+demo.camp.levels[i].toLocaleString('th-TH-u-nu-thai'),w=p.measureText(label).width+24;
   p.fillStyle='#171724e6';p.strokeStyle='#e2bc71';p.beginPath();p.roundRect(u*10-w/2,v*10-14,w,30,7);p.fill();p.stroke();p.fillStyle='#fff1ce';p.fillText(label,u*10,v*10+1)
  }
  for(const [,i,u,v,contents] of town.innerHTML.matchAll(/data-yield="(\d+)".*?style="left:([\d.]+)%;top:([\d.]+)%">([^<]+)/g)){
   const label=contents.replace('📦','ชาวบ้าน').replace('🧑‍🌾','ฮีโร่').replace('🌾','ฟาร์ม').replace('🪵','ไม้').replace('⛏','หิน').replace(/[0-9]/g,n=>'๐๑๒๓๔๕๖๗๘๙'[n]),w=p.measureText(label).width+22;
   p.fillStyle='#203f30';p.lineWidth=2;p.strokeStyle='#ffdc86';p.beginPath();p.roundRect(u*10-w/2,v*10-17,w,34,12);p.fill();p.stroke();p.fillStyle='#fff2bc';p.fillText(label,u*10,v*10+1)
  }
  fs.writeFileSync(process.env.CAMP_PREVIEW,pic.toBuffer('image/png'))
 }
 const original=JSON.stringify(demo);
 assert.equal(x.townMeeting(demo.camp,6).speaker,0);
 assert.equal(x.townMeeting(demo.camp,11).speaker,1);
 assert.equal(x.townMeeting({...demo.camp,people:{count:1}},6),null);
 assert.match(x.townMeeting({...demo.camp,ruins:1},6).line,/ควัน/);
 const shops=[[1,285,448],[5,278,753]];
 assert.equal(x.townVisit(10,0,shops).alpha,0);
 assert.equal(x.townVisit(15,0,shops).face,1);
 assert.equal(x.townVisit(32,0,shops).id,5);
 assert.equal(x.townVisit(0,0,[]),null);
 assert.equal(x.townVisit(22,0,shops).y,x.townVisit(0,0,shops).y);
 const now=Date.now();let state=demo;
 for(const op of ['harvest','collectWork','villageTake']){
  const cmd={op,id:0,seq:state.seq};
  state=C.apply(state,cmd,500,now).state;
  assert.equal(C.apply(state,cmd,500,now).err,'stale');
  x.campTown(state,btn,'');
  assert.equal((town.innerHTML.match(/data-yield=/g)||[]).length,op==='harvest'?4:op==='collectWork'?1:0);
 }
 assert.equal(JSON.stringify(demo),original);
 assert.deepEqual([state.camp.wood,state.camp.stone],[122,102]);
 const actors=[];
 x.campResident=(...args)=>actors.push(args);
 const trip=C.clean({...demo,xp:{0:0,1:0},team:[1],until:now+60000,camp:{...demo.camp,ruins:2}});
 x.campTown(trip,btn,'');frame(8000);
 assert.equal(actors.length,1);assert.equal(actors[0][0],0);assert.ok(actors[0][2]>700);
 frame(10000);assert.equal(actors.length,1);
 frame(16000);assert.equal(actors.length,2);
 demo.camp.ruins=65;x.campTown(demo,btn,'');frame(2500);assert.match(hint.innerHTML,/ซ่อมค่าย/);
 demo.guard.logs=[C.muster(demo,Date.now(),0)];x.campTown(demo,btn,"");tap({plot:"6"});assert.match(info.innerHTML,/gWatch/);
 console.log('PASS map gestures, 10 sites, conversations, shop visits, fire and away exclusions, all 3 claims and duplicate prevention')
}
run().catch(e=>{console.error(e);process.exitCode=1});
