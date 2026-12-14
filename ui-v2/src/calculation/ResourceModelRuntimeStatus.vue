<script setup>
import { computed } from 'vue'
import { runtimeStatusOf } from './resourceModelRuntimeStatus.js'

// 只读：运行时读数取引擎侧那份诊断对象，主角色取队伍首位（决定显示哪一包的 sha）。
const props = defineProps({ snapshot: Object, title: { type: Boolean, default: true } })
const status = computed(() => runtimeStatusOf(
  props.snapshot?.result?.resourceModelRuntime,
  props.snapshot?.input?.team?.main ?? '',
))
</script>

<template>
  <div class="runtime-status" role="status">
    <p v-if="title" class="runtime-title">统一资源模型运行时（实验）</p>
    <div class="runtime-cells">
      <p class="runtime-cell"><span>状态</span><b>{{ status.stateLabel }} · {{ status.effectiveLabel }}</b></p>
      <p class="runtime-cell"><span>包 sha</span><b class="runtime-hex">{{ status.packageSha }}</b></p>
      <p class="runtime-cell"><span>资源</span><b>{{ status.admissionLabel }}</b></p>
      <p class="runtime-cell"><span>指纹</span><b class="runtime-hex">{{ status.digest }}</b></p>
    </div>
    <p class="runtime-note">开关：{{ status.flagLabel }}<template v-if="status.packageShaSource !== '—'">（{{ status.packageShaSource }}）</template></p>
    <p v-if="status.blockedSummary" class="runtime-note">未准入原因：{{ status.blockedSummary }}</p>
  </div>
</template>

<style scoped>
/* 小屏不破版：换行流式布局 + min-width:0（长 sha 只在自己格子里折行，不撑宽外框） */
.runtime-status { display: flex; flex-wrap: wrap; gap: .15rem .5rem; min-width: 0; }
.runtime-title { width: 100%; margin: 0; font-size: .85rem; font-weight: 650; }
.runtime-cells { display: flex; flex-wrap: wrap; gap: .2rem .9rem; min-width: 0; }
.runtime-cell { display: flex; flex-wrap: wrap; gap: .25rem; align-items: baseline; min-width: 0; margin: 0; font-size: .8rem; }
.runtime-cell span { color: var(--muted); }
.runtime-hex { min-width: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .74rem; word-break: break-all; }
.runtime-note { width: 100%; min-width: 0; margin: 0; font-size: .78rem; color: var(--muted); overflow-wrap: anywhere; }
</style>
