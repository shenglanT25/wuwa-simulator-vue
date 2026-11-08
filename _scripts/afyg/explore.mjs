import { boot } from '../回归探针.mjs';

const { run, errs } = await boot();
if (errs.length) console.log('BOOT ERRS:', errs);

const q = (label, expr) => {
  try {
    const v = run(expr);
    console.log(label, '=>', typeof v === 'string' ? v : JSON.stringify(v));
  } catch (e) {
    console.log(label, 'FAILED:', String(e).split('\n')[0]);
  }
};

q('plans', `JSON.stringify(PLANS.map(function(p){return [p.id,p.name,(p.axis||[]).length]}))`);
q('zoneHist', `(function(){var h={};for(var i=0;i<BUFFS.length;i++){var z=BUFFS[i].zone||"(none)";h[z]=(h[z]||0)+1}return JSON.stringify(h)})()`);
q('resSamples', `JSON.stringify(BUFFS.filter(function(b){return b.zone==='res'}).slice(0,12).map(function(b){return [b.id,b.value,b.dur]}))`);
q('defSamples', `JSON.stringify(BUFFS.filter(function(b){return b.zone==='def'}).slice(0,8).map(function(b){return [b.id,b.value,b.dur]}))`);
q('elemTypes', `JSON.stringify(Array.from(new Set(BUFFS.filter(function(b){return b.elemType}).map(function(b){return b.elemType}))))`);
q('skillTypes', `JSON.stringify(Array.from(new Set(BUFFS.reduce(function(a,b){return a.concat(b.skillTypes||[])},[]))))`);
q('typesZones', `JSON.stringify(Array.from(new Set(BUFFS.filter(function(b){return b.type}).map(function(b){return b.zone+':'+b.type}))))`);
q('effectsZones', `JSON.stringify(Array.from(new Set(BUFFS.filter(function(b){return b.effect}).map(function(b){return b.zone+':'+b.effect}))))`);
q('teamZanfei', `JSON.stringify((function(){var p=PLANS.filter(function(x){return x.id==='plan_zanfei'})[0];var s=new Set();p.axis.forEach(function(r){s.add(chrCN(r.chr))});return Array.from(s)})())`);
q('teamJin', `JSON.stringify((function(){var p=PLANS.filter(function(x){return x.id==='plan_jin'})[0];var s=new Set();p.axis.forEach(function(r){s.add(chrCN(r.chr))});return Array.from(s)})())`);
q('whiteAtk', `JSON.stringify((function(){var o={};['赞妮','菲比','漂泊者-衍射','今汐','折枝','守岸人'].forEach(function(c){try{o[c]=whiteAtkOf(c)}catch(e){o[c]='ERR:'+e.message}});return o})())`);
q('charPanelKeys', `JSON.stringify(Object.keys(CHARS[Object.keys(CHARS)[0]]))`);
q('charSample', `JSON.stringify((function(){var k=Object.keys(CHARS).filter(function(x){return (CHARS[x].name||'')==='赞妮'})[0];return CHARS[k]})())`);
