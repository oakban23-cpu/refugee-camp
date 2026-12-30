const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'../..'));
const page=require('../../page').pageBytes('public/index.html').toString();
const get=(a,b)=>{const i=page.indexOf(a),j=page.indexOf(b,i+1);if(i<0||j<i)throw Error(a);return page.slice(i,j)};
let scene=get('function prologueStart(done){','const GX={tex:');
if(!scene.includes('const dawn='))throw Error('dawn scene missing');
const data=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync('public/'+f).toString('base64');
const images=Object.fromEntries(['sky','hero','boss','wings','skills','vfx','eyes','relics','elements','horizon','clouds','islands','knight','faces','armor','titan','flight','finale','wrath','wrath-wings'].map(k=>[k,data('dawn-'+k+'.webp','image/webp')]));
scene=scene.replaceAll("'/dawn-'+key+'.webp'",'assets[key]').replace("'/dawn-score.mp3'",JSON.stringify(data('dawn-score.mp3','audio/mpeg')));
scene=scene.replace("'/dawn-combat.mp3'",JSON.stringify(data('dawn-combat.mp3','audio/mpeg')));
const sound=get('let SAB=null,SVOL=1;','const SKS={')+get('function proSfx(i){','let csSel=');
// Only the standalone preview has a shortcut to the battle.
scene=scene.replace('function prologueStart(done){','function prologueStart(done,quick){')
 .replace("say(INTRO,()=>{P.ph='fight';","if(quick===4){P.ph='fight';P.ft=2;P.hp=P.dsp=HPM*.505;P.aT=3.4;P.tip=1}else if(quick===3){P.ph='end';P.end=1}else if(quick){P.ph='fight';P.tip=1}else say(INTRO,()=>{P.ph='fight';");
scene=scene.replace('P.ft<12||','P.ft<(quick===2?1:12)||').replace('P.ft<17&&','quick!==2&&P.ft<17&&');
const demo=`<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"><title>Refugee Camp · ปีกรุ่งอรุณ</title>
<style>*{box-sizing:border-box}body{margin:0;background:#090714;color:#fff9df;font:16px system-ui;overflow:hidden;user-select:none}main{position:fixed;inset:0;display:grid;place-content:center;text-align:center;background:linear-gradient(#12000b44,#08051770 32%,#070311ee 90%),var(--art) center/cover}h1{font-size:clamp(36px,6vw,78px);margin:0;line-height:1.5;background:linear-gradient(#fff,#fff1bb 58%,#b5762b);background-clip:text;color:transparent;filter:drop-shadow(0 4px 9px #000)}small{letter-spacing:.32em;font:700 14px Georgia;letter-spacing:.3em;text-shadow:0 1px 4px #000}button{display:block;border:1px solid #e9c982;background:#160f21dd;color:#ffe5ae;min-width:200px;padding:12px 28px;cursor:pointer;margin:32px auto 18px;font:700 17px system-ui;border-radius:4px;outline:1px solid #b7965966;outline-offset:4px}#finale,#clash,#battle,#story{margin:12px auto;font-size:14px;padding:8px 22px;background:#140d21b8}@media(max-height:470px){h1{font-size:26px}button{margin:12px auto;padding:7px 22px}p{font-size:13px}}@media(max-height:410px){main{grid-template-columns:auto auto;column-gap:16px}h1,p,small{grid-column:1/-1}button,#battle,#clash,#story{min-width:0;margin:8px 0}}@media(max-height:580px){main{grid-template-columns:auto auto;column-gap:14px}h1,p,small,#rage{grid-column:1/-1}button,#finale,#battle,#clash,#story{margin:7px auto;padding:6px 16px;min-width:0}small{display:none}}button:hover{background:#45212b}p{font-size:14px;color:#eeebef;text-shadow:0 1px 4px black;margin:0 20px}</style></head><body>
<main><small>REFUGEE CAMP</small><h1>ปีกรุ่งอรุณ</h1><p>เอลิออส &nbsp; ✦ &nbsp; นิฮิลอธ<br>ใช้สกิลโจมตีให้เลือดบอสเหลือครึ่งหลอด</p><button id="rage">ปลุกร่างคราสคลั่ง</button><button id="finale">ดูฉากปิดศึก</button><button id="clash">ท้าชนพลัง</button><button id="story">บินเข้าสู่สมรภูมิ</button><button id="battle">ลองทั้ง 8 สกิลทันที</button><p>แตะสกิลด้านขวา · ลากจอยซ้ายเพื่อบิน<br>คอมพิวเตอร์ใช้ WASD และปุ่ม 1–8</p></main>
<script>
const assets=${JSON.stringify(images)};
document.body.style.setProperty('--art','url("'+assets.horizon+'")');
let ac=null,muted=false,musOn=true;
const PERF={tt3:true},CFGV={vm:.84,shk:1},acx=()=>ac,sfxDest=a=>a.destination;
function sfx(n){if(n==='boss')sGrowl(90,.8,.25,0);else sBell(440,2,.1,0)}
${sound}
${scene}
const button=document.querySelector('#battle');
const challenge=document.querySelector('#clash');
const finaleBtn=document.querySelector('#finale');
const rageBtn=document.querySelector('#rage');
rageBtn.onclick=finaleBtn.onclick=challenge.onclick=button.onclick=document.querySelector('#story').onclick=e=>{
 if(window.PRO_ON)return;
 if(!ac&&window.AudioContext)ac=new AudioContext();if(ac)ac.resume();
 prologueStart(()=>{button.innerText='ลองทั้ง 8 สกิลอีกครั้ง'},e.currentTarget===rageBtn?4:e.currentTarget===finaleBtn?3:e.currentTarget===challenge?2:e.currentTarget===button)
};
</script></body></html>`;
fs.writeFileSync(process.argv[2]||'/tmp/epic/demo.html',demo)
