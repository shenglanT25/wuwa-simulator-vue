import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'

const root = path.resolve(process.cwd())
const ctx = { window: {}, console }
vm.createContext(ctx)
for (const file of ['data/机制-状态.js','data/增益-BUFFS.js','data/角色-面板.js','data/角色-技能.js']) {
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file})
}
const W=ctx.window
const cn=k=>(W.DATA_CHARS?.[k]?.name)||k
const normCn=k=>String(cn(k)).replace(/·/g,'-')
const official=[]
const cache=path.join(root,'_scripts/_appfeng-cache')
for(const f of fs.readdirSync(cache).filter(x=>/^\d+\.json$/.test(x))){
  const j=JSON.parse(fs.readFileSync(path.join(cache,f),'utf8'))
  for(const [i,s] of (j.skill||[]).entries()){
    if(s.type!=='延奏技能') continue
    const text=(s.des||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
    if(/下一个?登场角色|下一位登场角色|下一名登场角色/.test(text)&&/切换至其他角色|切换至其他|提前结束/.test(text)){
      official.push({chr:normCn(j.name),file:f,pointer:`/skill/${i}/des`,name:s.name,text})
    }
  }
}
const prod=[]
for(const b of W.DATA_BUFFS||[]) if(b.forNext) prod.push({src:'static',id:b.id,chr:cn(b.chr),key:b.chr,skill:b.skill,name:b.name,off:b.offOnLeave||null,untilLeave:b.untilLeave||false,fromSet:b.fromSet||null,chain:b.chain||null,scope:b.scope||null})
for(const [chr,def] of Object.entries(W.DATA_STATES||{})){
  for(const [i,r] of (def.rules||[]).entries()) for(const b of r.buff||[]) if(b.forNext){
    prod.push({src:'dynamic',id:b.id,chr,key:chr,rule:i,on:r.on,phase:r.phase||null,when:r.when||null,name:b.name,off:b.offOnLeave||null,untilLeave:b.untilLeave||false,fromSet:b.fromSet||null,chainMin:r.chainMin||null})
  }
}
const rows=official.map(o=>{
  const cand=prod.filter(p=>normCn(p.chr)===o.chr && !p.fromSet && !p.chain && !p.chainMin)
  return {...o,declarations:cand,ok:cand.length>0&&cand.every(p=>p.off==='afterEnter')}
})
const missing=rows.filter(r=>!r.ok)
const forNextTrueOff=prod.filter(p=>p.off===true)
const negativeEffectWrites=[]
const effects=new Set(['光噪效应','聚爆效应','霜渐效应','霜冻效应','风蚀效应','电磁效应','虚湮效应','电磁爆发'])
for(const [chr,def] of Object.entries(W.DATA_STATES||{})){
  for(const [i,r] of (def.rules||[]).entries()){
    for(const [k,sp] of [['target',r.target],...(Array.isArray(r.targets)?r.targets.map((x,j)=>[`targets[${j}]`,x]):[])]){
      if(sp&&effects.has(sp.name)&&Number(sp.add)<0) negativeEffectWrites.push({chr,rule:i,key:k,name:sp.name,add:sp.add,consume:sp.consume??null,phase:r.phase||null})
    }
  }
}
console.log(JSON.stringify({officialCount:rows.length,productionForNext:prod.length,missing,forNextTrueOff,negativeEffectWrites,all:rows},null,2))
process.exitCode=missing.length||forNextTrueOff.length||negativeEffectWrites.some(x=>x.consume!==false)?1:0
