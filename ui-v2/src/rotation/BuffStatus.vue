<script setup>
defineProps({ status: String, effect: Boolean })
const labels = { skill: '本技能享受', character: '角色享受', inactive: '未触发/未生效', red: '角色未享受', unknown: '无法确认' }
</script>
<template>
  <strong class="buff-status" :class="status || 'unknown'">{{ effect ? '本行独立效应享受' : labels[status] || labels.unknown }}</strong>
</template>
<style scoped>
.buff-status { margin-inline-start: .35rem; }
.skill { color: #65bd80; }
.character { color: #e5c15c; }
.inactive { color: var(--muted); }
.red { color: #f08080; }
.unknown { color: var(--muted); }
</style>
