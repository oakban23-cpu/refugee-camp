'use strict';
// Private camp only. Keep the shared world UI and older town view untouched.
const town='#ov #hq #town.haven',menu=town+' .hmShade',page='#ov #hq.campPage';
module.exports=`<style>
#hq .campEmblem{display:inline-block;width:20px;height:20px;vertical-align:middle;background:url(/camp-icons.webp) no-repeat;background-size:400% 400%;pointer-events:none;flex:none;margin-right:5px;clip-path:inset(1.4%);filter:drop-shadow(0 2px 1px #05091377)}
#hq .hcAlt{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
#hq.campPage,#town.haven{--rim:#b89a62;--gilt:#ffdf96;--sheet:linear-gradient(145deg,#1f3851,#142339 58%,#101d2d);--bevel:inset 0 1px #ffffff24,inset 0 -3px #060d1d40,0 2px 3px #05091366;--button:linear-gradient(#385372,#203750)}
${town} :is(.craftCard,.hmBar,.gdKit,.gdTop,.hvNear) button,${page} button:not(.empty,.gdSlot,.exLink,.gold){background:var(--button)!important;border:1px solid #738aa1!important;box-shadow:var(--bevel)!important;color:#fff5dc!important}
${town} .craftCard button.gold,${page} button.gold{background:linear-gradient(#fff0b2,#efb554 63%,#d49543)!important;border:1px solid #ffdc91!important;color:#39240e!important;box-shadow:var(--bevel)!important}
${town} button:focus-visible,${page} :focus-visible{outline:2px solid #88ffe5;outline-offset:2px}
${town} .craftShade{background:#060e1ba8;overscroll-behavior:contain}
${town} .craftCard{--pad:14px;width:min(490px,100%);padding:var(--pad);border:1px solid #e6bb6c;border-radius:19px;background:radial-gradient(ellipse at top,#29415a,transparent 75%),#101d30;box-shadow:0 18px 60px #010512aa,inset 0 0 0 3px #080f1c,inset 0 0 0 4px #bd99634f;scrollbar-width:thin;scrollbar-color:#bca170 #0d1725}
${town} .craftHead,${page} header{--scene:0%;position:relative;isolation:isolate;background:#122033;overflow:hidden;padding:12px 16px;min-height:86px;color:#fff2c7;text-shadow:0 2px 3px #080e19;border-bottom:1px solid var(--rim)}
${town} .craftHead{margin:calc(-1 * var(--pad)) calc(-1 * var(--pad)) 12px;top:calc(-1 * var(--pad));position:sticky;z-index:3}
${town} .craftHead:before,${page} header:before{content:'';position:absolute;right:0;top:50%;width:100%;min-width:350px;aspect-ratio:4/1;transform:translateY(-50%);z-index:-1;background:linear-gradient(90deg,#071528ed,#08142970 49%,transparent 83%),url(/camp-scenes.webp) center var(--scene)/100% 400%;box-shadow:inset 0 -14px 18px #07121f52}
${town} .craftHead strong,${page} header strong{font-size:21px;line-height:1.25;color:#ffe6a6}
${town} .craftHead small{color:#fff4d6;font-size:13px;margin:3px 0 0}
${town} .craftHead button{min-height:39px;flex-shrink:0;padding:6px 12px!important;background:#101d30dd!important;border-color:var(--rim)!important}
${town} .craftCard:has(.craftBanner) .craftHead{--scene:33.333%}
${town} .craftCard.huntPanel .craftHead{--scene:66.667%}
${town} .craftCard.gateCard .craftHead{--scene:100%}
${town} .craftCard .craftLine{border-color:#dcc08242;padding:12px 0}
${town} .craftCard .craftLine>div{min-width:0}
${town} .craftCard>button{margin:4px 4px 4px 0!important;min-height:40px}
${town} .craftCard [role=status]:empty,${page}>[role=status]:empty{display:none}
${town} .craftCard small{line-height:1.55}
${town} .craftCard .craftWarn{color:#ffc592}
${town} .huntPanel{width:min(100%,555px)}
${town} .huntField{border:1px solid #b79660;box-shadow:0 3px 10px #05091266}
${town} .huntField canvas{position:static;z-index:auto}
${town} .gateRoster{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
${town} .gateRoster i{width:46px;height:46px}
${town} .gateRoster strong{font-size:16px;color:#ffdf9b}
${town} .gateChoices{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:4px 0 12px}
${town} .gateChoices button{min-height:48px;font-size:15px!important}
${town} .gateCard details{border-top:1px solid #ffd89b40;margin-top:10px;padding-top:9px;color:#cfdfeb;font-size:13px;line-height:1.65}
${town} summary{cursor:pointer;color:var(--gilt)}
${town} .frontMeters{display:flex;gap:5px;margin:4px 0}
${town} .frontMeters i{--bar:#fc7069;height:6px;flex:1;border-radius:5px;background:linear-gradient(to right,var(--bar) var(--fill,0%),#050e19 var(--fill,0%));box-shadow:0 0 0 1px #ffffff26}
${town} .frontMeters i+i{--bar:#55c9ff}
${town} .frontHud{max-width:calc(100% - 110px);box-shadow:var(--bevel)}
${town} .frontSkills button:not(.primed){border:2px solid var(--rim)!important;box-shadow:inset 0 0 0 2px #12192b,0 3px 6px #0007!important;border-radius:50%!important}

${town} .hcSquad{display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin:6px 0 12px}
${town} .hcSquad img{width:clamp(37px,10vw,48px);height:auto;background:radial-gradient(#36546a,#101f33);border:1px solid #937e60;border-radius:9px}
${town} .huntLoot{display:flex;flex-wrap:wrap;gap:6px 14px;padding:9px 0;color:var(--gilt);font-size:13px}
${town} .huntLoot span{white-space:nowrap}
${town} .huntPanel>button.gold{min-width:50%}
${town} .craftShade:has(.gateCard){background:linear-gradient(#090f2080,#091421dd),url(/siege-field.webp) left center/cover}
${town} .gateCard>button{font-size:12px!important}
${town} .gateCard .craftLine button{padding:6px 9px!important}
${town}.garden .gdTop{border-bottom:1px solid #bf9f604c;background:#0f2035a1;width:100%}
${town}.garden .gdTop strong{margin-right:auto;padding-left:6px}
${town}.garden .gdStatus{width:100%;background:#0b1c2996;border-block:1px solid #bf9f604c}
/* Destination and action selectors */
${menu} .craftHead button{font-size:24px!important;line-height:1!important;padding:0!important;width:38px!important;min-height:38px;border-radius:50%!important;align-self:flex-start;border-color:#ffe2a1!important;color:#ffe2a1!important}
${menu} .hmStats{display:flex;align-items:center;justify-content:space-between;color:#fff2c6;font-size:13px;font-variant-numeric:tabular-nums;gap:4px;margin:0 0 11px;flex-wrap:wrap}
${menu} .hmStats span{display:flex;align-items:center}
${menu} .hmStats span:last-child{color:#a7efd9}
${menu} .hmTabs,${menu} .hmPlaces:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
${menu} .hmTabs{background:#091628;border-radius:12px;padding:3px;gap:3px;border:1px solid #42556a}
${menu} .hmTabs button{min-height:40px;padding:5px!important;font-size:14px!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important;color:#ccdae9!important}
${menu} .hmTabs button[aria-pressed=true]{color:#35230e!important;background:linear-gradient(#ffedb1,#dfaa5b)!important;box-shadow:var(--bevel)!important;border-color:#ffdd93!important}
${menu} .hmEvent{display:flex;align-items:center;gap:9px;width:100%!important;min-height:40px;margin-top:10px!important;background:linear-gradient(100deg,#693631,#362534)!important;border-color:#bd7950!important;padding:5px 10px!important;color:#ffe5b2!important}
${menu} .hmEvent b{background:#ffce75;color:#622720;border-radius:50%;width:20px;line-height:20px}
${menu} .hmEvent span{margin-left:auto;font-size:21px;line-height:1}
${menu} .hmTitle{display:flex;align-items:center;gap:9px;margin:12px 0 6px;font-size:14px;font-weight:bold;color:var(--gilt)}
${menu} .hmTitle:before{content:'';width:7px;height:7px;background:#f1bf73;transform:rotate(45deg);box-shadow:inset 0 0 0 1px #ffeab4}
${menu} .hmTitle:after{content:'';flex:1;height:1px;background:linear-gradient(90deg,#e9ca8970,transparent)}
${menu} .hmGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;--light:#297774;--edge:#569999}
${menu} .hmGrid~.hmGrid{--light:#465f9b;--edge:#637fb2}
${menu} .hmGrid~.hmGrid~.hmGrid{--light:#87434b;--edge:#aa685f}
${menu} .hmGrid button,${menu} .hmPlaces button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:9px 1px 7px!important;border-color:var(--edge,#728ca6)!important;background:radial-gradient(ellipse at 50% 0%,var(--light,#3c5871),transparent 88%),#132436!important;min-width:0;font-size:13px!important;line-height:1.4!important;text-shadow:0 1px 2px #030b17;min-height:44px}
${menu} .hmGrid i{width:clamp(40px,12vw,56px);height:auto;aspect-ratio:1;margin:0}
${menu} .hmPlaces{margin-top:12px}
${menu} .hmPlaces button{flex-direction:row;justify-content:flex-start;text-align:left;padding:6px!important}
${menu} .hmPlaces canvas{position:static;z-index:auto;width:52px!important;height:49px!important;touch-action:pan-y;flex:none}
${menu} .hmPlaces small{margin:0!important;color:#ffda8c!important}

/* Walking and layout tools */
${town} .hmBar{position:absolute;top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;gap:6px;pointer-events:none;align-items:center}
${town} .hmBar>*{background:#0e2034ed;border:1px solid var(--rim);border-radius:13px;padding:7px 10px;font-size:13px;line-height:1.5;box-shadow:var(--bevel)}
${town} .hmBar strong{color:#ffe3a0}
${town} .hmBar small{color:#fff2d0}
${town} .hmBar button{pointer-events:auto;font-size:13px!important;min-height:44px;padding:7px 10px!important}
${town} .hmBar button[data-action]{background:linear-gradient(#297864,#14534d)!important;border-color:#8aceac!important}
${town} .hmBar [data-hv=exit]{margin-left:auto!important}
${town} .hmOpen{position:absolute;right:max(15px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));background:linear-gradient(#fff0ae,#e2ad58)!important;border:1px solid #ffdfa2!important;color:#352410!important;font-size:16px!important;box-shadow:0 3px 0 #76512a,0 6px 14px #0005!important;min-height:48px;padding:7px 16px!important;border-radius:15px!important}
${town} .hmOpen i{width:32px;height:32px}
${town} .hmOpen em{position:absolute;top:-4px;right:-3px;border-radius:50%;width:12px;height:12px;background:#ef4732;border:2px solid #ffdd93}
${town} .hmOpen~.hvNear{bottom:calc(84px + env(safe-area-inset-bottom))}
${town} .hmToast{position:absolute;top:78px;left:50%;transform:translateX(-50%);text-align:center;border-radius:16px;background:#0d2329ef;color:#ffedae;padding:7px 16px;pointer-events:none;width:max-content;max-width:88%}
${town}:has(.craftShade) :is(.hmBar,.hmOpen,.hvNear,.hvStick){visibility:hidden}
${town}.garden{background:radial-gradient(ellipse at center,#234356,#101c2c 75%)}
${town}.garden .gdKit{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:min(100%,540px);padding:6px 10px max(12px,env(safe-area-inset-bottom))}
${town}.garden .gdKit button{padding:5px 2px!important;min-height:46px}
${town}.garden .gdKit button:before{content:'';display:block;margin:0 auto 3px;width:31px;height:31px;background:url(/camp-garden.webp) 0 0/200% 200%}
${town}.garden [data-garden="1"]:before{background-position:100% 0!important}
${town}.garden [data-garden="2"]:before{background-position:0 100%!important}
${town}.garden [data-garden="3"]:before{background-position:100% 100%!important}
${town}.garden .gdKit [data-garden="4"]:before{background:repeating-conic-gradient(#b09774 0 25%,#e4cfa7 0 50%) 0 0/15px 15px;border:1px solid #795c43;border-radius:4px}
${town}.garden .gdKit :is([data-garden=move],[data-garden=flip],[data-garden=erase]):before{content:'✥';background:none;font-size:25px;line-height:31px}
${town}.garden .gdKit [data-garden=flip]:before{content:'⇆'}
${town}.garden .gdKit [data-garden=erase]:before{content:'↶'}
${town}.garden .gdKit button[aria-pressed=true],${town}.garden .gdTop button[data-garden=save]{background:linear-gradient(#fff2b7,#e3a548)!important;color:#31220f!important;border-color:#ffe78c!important}
${town}.garden .gdMap canvas{border:1px solid #d6b679;border-radius:12px}

/* Management, roster, expeditions, equipment and construction */
#ov:has(>#hq.campPage){background:radial-gradient(ellipse at 50% 0%,#253e59f7,#081424fc 80%)!important}
${page} header{border-radius:14px 14px 0 0;border:1px solid var(--rim);gap:9px;padding:12px}
${page} header:before{background-image:linear-gradient(90deg,#061121ed,#081825a8 44%,transparent 78%),url(/camp-scenes.webp)}
${page} header>i{width:54px;height:54px;margin:0}
${page} header small{font-size:12px;color:#fff0c6}
${page} .campPurse{font-size:12px;text-align:right;background:#0c192dc9;border-radius:10px;padding:6px 9px;margin-left:auto}
${page} .campPurse b{font-size:14px}
${page} nav.hmNav{display:grid;grid-template-columns:1fr 1.45fr;position:sticky;top:0;z-index:5;background:#102034;padding:7px;border-radius:0 0 12px 12px;border:1px solid #ac905c;border-top:0;margin:0 0 10px;box-shadow:0 4px 12px #0003}
${page} nav.hmNav button[hidden]{display:none!important}
${page} .hmSite{width:100%!important;margin:12px 0 6px}
${page} :is(.hmNav select,.hmSite,.cmBox select){background:#0c192b;color:#ffdf9a;border-radius:9px;border:1px solid var(--rim);font:inherit;padding:7px 9px;min-width:0;max-width:100%;width:100%;min-height:40px}
${page} :is(.cmBox,.vBox,.exHero,.exEntry,.ctName,#hqTrain,.gdStage){background:var(--sheet);border:1px solid #56738a;border-radius:12px;box-shadow:inset 0 1px #ffffff12,0 3px 8px #0611205c}
${page} :is(.cmBox,.vBox,.hqrow) strong{color:#ffdf9a;font-size:15px}
${page} .cmBox{padding:13px;gap:8px}
${page} :is(.cmBox,.vBox) small{line-height:1.55;color:#cfdeee}
${page} .cmBox progress{accent-color:#60d8b1;height:12px}
${page} .campModel{width:96px;height:87px;position:static;float:right;z-index:auto;margin:0 0 4px 10px;background:radial-gradient(ellipse,#bf8b4e60,transparent 69%)!important}
${page} .vBox:has(.campModel){display:flow-root;padding:14px;line-height:1.65}
${page} .vBox:has(.campModel) .vBill{clear:both;margin:10px 0;padding:8px 0;border-block:1px solid #c3a97744;color:#ffe1a4}
${page} .hqteam>div,${page} article{box-shadow:0 3px 9px #030e1d70}
${page} .hqinfo img,${page} .exHero>img{border-radius:9px;background:radial-gradient(ellipse at 50% 60%,color-mix(in srgb,var(--t,#67caba) 30%,transparent),transparent 72%)}
${page} .hqstats{padding:8px 0;color:#dfe9f8}
${page} .gdStage{background:linear-gradient(#111e35db,#06111de8),url(/siege-field.webp) center/cover}
${page} .villageJob{border-top:1px solid #91b5c236;padding:8px 0}
${page} .villageJob i{height:26px;width:26px}
${page} .villageJob button{min-width:36px;min-height:36px}
@media(prefers-reduced-motion:no-preference){
 ${town} .craftCard{animation:campReveal .22s ease-out}
 ${menu} .hmGrid button i,${menu} .hmPlaces button canvas{transition:transform .18s ease-out}
 ${menu} .hmGrid button:is(:hover,:focus-visible) i,${menu} .hmPlaces button:hover canvas{transform:translateY(-2px) scale(1.08)}
 ${town} .hmOpen em{animation:campPulse 2.3s infinite}
 ${town} .craftHead:after,${page} header:after{content:'';position:absolute;z-index:-1;left:58%;bottom:4px;width:3px;height:3px;pointer-events:none;border-radius:50%;background:#ffeaad;box-shadow:45px -21px 2px #ffd979,-29px -9px 2px #fff5b2,81px -6px 2px #fff7b4,27px 12px 1px #ffea94,97px 7px 1px #ffe8a5;animation:campDrift 5s ease-in-out infinite}
 @keyframes campDrift{0%,100%{opacity:0}30%,60%{opacity:.95}to{transform:translate(17px,-52px)}}
 @keyframes campReveal{from{opacity:.4;transform:translateY(8px) scale(.985)}}
 @keyframes campPulse{50%{box-shadow:0 0 9px 3px #ffae51bb}}
}
@media(max-width:370px){
 ${town} .hmBar>*{padding:5px;font-size:12px}
 ${town} .hmBar button{padding:5px!important;font-size:12px!important}
 ${town} .craftCard{--pad:9px}
 ${menu} .hmGrid{gap:4px}
 ${menu} .hmGrid button{font-size:11px!important}
 ${menu} .hmStats{font-size:11px}
 ${menu} .hmPlaces canvas{width:36px!important;height:34px!important}
 ${menu} .hmPlaces button{font-size:12px!important;padding:4px!important}
 ${page} header{padding:8px}
 ${page} header>i{width:38px;height:38px}
 ${page} header strong{font-size:18px}
 ${town}.garden .gdTop button{padding:5px!important}
}
@media(max-height:690px){
 ${menu} .craftHead{min-height:64px;padding:6px 10px;margin-bottom:6px}
 ${menu} .hmStats{margin-bottom:5px}
 ${menu} .hmTitle{margin:5px 0 3px}
 ${menu} .hmGrid i{width:36px}
 ${menu} .hmGrid button{padding:5px 1px!important;gap:3px}
 ${menu} .hmEvent{margin-top:5px!important}
}
@media(max-height:500px) and (min-width:600px){
 ${town} .craftCard{--pad:10px}
 ${menu} .craftCard{width:min(710px,100%)}
 ${menu} .craftHead{min-height:48px;padding:4px 12px}
 ${menu} .craftHead strong{font-size:17px}
 ${menu} .craftHead small{display:inline;margin-left:8px}
 ${menu} .hmStats{float:right;width:48%;height:38px}
 ${menu} .hmTabs{width:49%}
 ${menu} .hmTabs button{min-height:32px;padding:2px!important}
 ${menu} .hmActions:not([hidden]){clear:both;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px 9px}
 ${menu} .hmTitle{grid-row:2}
 ${menu} .hmGrid{grid-row:3;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 ${menu} .hmGrid button{padding:4px 2px!important;gap:1px}
 ${menu} .hmEvent{grid-column:1/-1;min-height:32px}
 ${menu} .hmPlaces:not([hidden]){grid-template-columns:repeat(5,minmax(0,1fr))}
 ${menu} .hmPlaces button{flex-direction:column;text-align:center;gap:0}
 ${town}.garden .gdKit{grid-template-columns:repeat(2,minmax(0,1fr));padding:2px 4px}
 ${town}.garden .gdKit button{min-height:34px;padding:3px!important}
 ${town}.garden .gdKit button:before{display:inline-block;width:21px;height:21px;line-height:21px;vertical-align:middle;margin:0 3px 0 0;font-size:19px}
}
</style>`;
