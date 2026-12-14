<script setup>
const props = defineProps({ writes: Array })
const types = new Map(Object.entries({ gain: '生成', take: '消耗', set: '设值', clear: '清空',
  passive: '被动生成', decay: '被动衰减', fix: '异常处置', manual: '手填资源',
  before: '本行前覆盖', after: '下一事件前覆盖' }))
const phases = new Map([['pre', '命中前'], ['post', '命中后']])
</script>

<template>
  <div data-resource-writes>
    <h4>本步全队资源逐笔明细</h4>
    <p v-if="!props.writes.length">逐笔变化未记录</p>
    <template v-else>
      <p>按全轴写入顺序列出实际变化。延迟结算的被动归到触发命中，可能跨越快照区间。</p>
      <table>
        <thead><tr><th>顺序／拍点</th><th>当拍动作</th><th>角色／资源</th><th>前 → 后（变化）</th><th>类型</th></tr></thead>
        <tbody>
          <tr v-for="w in writes" :key="w.order" :data-resource-write="w.key" :data-write-order="w.order">
            <td>#{{ w.order }} · {{ w.t == null ? '时刻未记录' : `${w.t} 秒` }}
              <small v-if="w.phase">{{ w.trigger === 'hit' ? phases.get(w.phase) ?? '时机未记录' : '动作结算后' }}</small></td>
            <td>{{ w.eventActor || '角色未记录' }} · {{ w.action || '动作未记录' }}</td>
            <th scope="row">{{ w.actor || '角色未记录' }} · {{ w.label || '名称未记录' }}<small v-if="w.target">（{{ w.target }}）</small></th>
            <td>{{ w.before }} → {{ w.after }}（{{ w.delta > 0 ? '+' : '' }}{{ Number(w.delta.toPrecision(10)) }}）</td>
            <td>{{ types.get(w.operation) ?? '类型未记录' }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </div>
</template>

<style scoped>
h4 { margin: .4rem 0; }
p { color: var(--muted); font-size: .78rem; margin: 0 0 .4rem; }
table { width: 100%; border-collapse: collapse; font-size: .82rem; overflow-wrap: anywhere; }
th, td { padding: .15rem .3rem; text-align: start; border-bottom: 1px solid var(--line); }
thead th, small { color: var(--muted); font-size: .76rem; }
</style>
