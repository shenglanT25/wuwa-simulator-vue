import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('鸣潮伤害模拟器.html', 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
const g = {
  console, window:null, globalThis:null, self:null,
  document:{getElementById(){return {style:{},classList:{add(){},remove(){},contains(){return false}},innerHTML:'',textContent:'',value:'',checked:false,appendChild(){},addEventListener(){},querySelector(){return {style:{}}},querySelectorAll(){return []}}},querySelector(){return {style:{},classList:{add(){},remove(){},contains(){return false}}},querySelectorAll(){return []},body:{},head:{},createElement(){return {style:{},classList:{add(){},remove(){},contains(){return false}}}},addEventListener(){}},
  localStorage:{getItem(){return null},setItem(){},removeItem(){}}, navigator:{}, location:{}, setTimeout(){}, clearTimeout(){}, setInterval(){}, clearInterval(){}, requestAnimationFrame(){}, cancelAnimationFrame(){}, matchMedia(){return{matches:false,addEventListener(){}}}, getComputedStyle(){return{getPropertyValue(){return''}}}, alert(){}, confirm(){return true}, prompt(){return null}, addEventListener(){}, performance:{now(){return 0}}, screen:{}, JSON, Math, Date, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Promise, isNaN, parseFloat, parseInt, encodeURIComponent, decodeURIComponent, structuredClone,
  echarts:{init(){return{setOption(){},resize(){},dispose(){},on(){},off(){},getOption(){return{}},getWidth(){return 800},getHeight(){return 300}}},graphic:{},color:{},registerTheme(){}}
};
g.window=g;g.globalThis=g;g.self=g;
const ctx=vm.createContext(g);
for (const f of ['角色-面板.js','角色-技能.js','增益-BUFFS.js','声骸-套装.js','声骸-首位.js','武器-数据.js','枚举-声骸.js','枚举-效应.js']) {
  try { vm.runInContext(fs.readFileSync('data/'+f,'utf8'), ctx, {filename:f}); console.log('data ok',f); } catch(e){ console.log('data err',f,e.stack); process.exit(1); }
}
for (const code of scripts) {
  try { vm.runInContext(code, ctx, {filename:'inline.js'}); console.log('inline ok', code.length); }
  catch(e){ console.log('INLINE ERROR\n'+e.stack); process.exit(1); }
}
console.log('SKILLS', Object.keys(g.SKILLS||{}).length);
