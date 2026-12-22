'use strict';
// Verify the actual inventory markup for both exports, without a canvas or a loaded atlas.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),eclipse=require('../../eclipse')();
const slots=['w','a','c','h','b'],urls=new Set();
for(const sl of slots){
 const src=eclipse.iconURL(sl);
 const buf=fs.readFileSync(path.join(root,'public',src));
 assert.equal(buf.toString('ascii',8,12),'WEBP');
 assert.equal(buf.toString('ascii',12,16),'VP8 ');
 assert.equal(buf.readUInt16LE(26)&0x3fff,192);
 assert.equal(buf.readUInt16LE(28)&0x3fff,192);
 urls.add(src);
}
assert.equal(urls.size,5);
assert.equal(eclipse.iconURL('bad'),null);
for(const file of ['public/index.html','dev/src/index.html']){
 const html=require('../../page').pageBytes(path.join(root,file)).toString();
 function part(a,b){
  const start=html.indexOf(a),end=html.indexOf(b,start+a.length);
  assert(start>=0&&end>start,a);return html.slice(start,end);
 }
 const c=vm.createContext({RCL:[],RTINT:[],lootTier:()=>6,lootColor:()=>'gold',CFGV:{vfx:0},
  MAXBAG:50,SI:{w:'empty'},me:{cls:'mage',mat:{},gold:0,bag:[]},ITI:{on:false},SLOTS:slots,setHtml:()=>''});
 vm.runInContext([part('function itUpLv(u)','function itBottle('),
  part('function eclipseRegalia(){','const gearSets=('),
  'const gearSets={eclipse:eclipseRegalia()};',
  part('function cellH(it,attr,sel,slot,cmp){','function detH(')].join('\n'),c);
 const shop=vm.runInContext('gearSets.eclipse.shop()',c);
 for(const sl of slots){
  const src=eclipse.iconURL(sl);
  assert(shop.includes('src="'+src+'"'));
  assert.equal(c.itEquipURL(sl,6,'any',7,0,0),src);
  assert(c.itSetIco('7',sl).includes('width:26px'));
  for(const cls of ['melee','archer','assn','mage','sup'])for(const u of [0,7,10,15,30]){
   c.me.cls=cls;
   const it={sl,u,ss:7,r:6,L:23,cz:1,lk:1};
   assert.equal(c.itIcoURL(it),src);
   const bag=c.cellH(it,'data-gp="bag:0"',false,sl);
   for(const tag of [bag,c.cellH(it,'disabled',false),c.itIcoImg(it,sl,48),c.itSetIco(7,sl)]){
    assert(tag.includes('src="'+src+'"'));assert(tag.includes(eclipse.info.pn[sl]));
    assert.doesNotMatch(tag,/canvas|data:image/);
   }
   assert.match(bag,/width:38px/);assert.match(bag,/lkI/);
   assert.equal(bag.includes('outline:'),u>=7);
   if(u)assert(bag.includes('>+'+u+'<'));
  }
 }
 assert.equal(c.itIcoH(null,'w'),'empty');
 assert.equal(c.itSetIco(6,'w'),'empty');
 console.log('PASS',file,'painted icons: five classes, five upgrade levels, five slots, bag, detail, forge, collection');
}
