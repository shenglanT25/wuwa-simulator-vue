import { computed, getCurrentInstance, onBeforeUnmount, ref, watch } from 'vue'
import { applyAnalysisProfile, ANALYSIS_CHAINS, ANALYSIS_METRICS, ANALYSIS_OVERLAY_LIMIT, ANALYSIS_WEAPONS, comparisonMetrics,
  inputSignature, makeAxisOverlay, profileOf, relativeDelta, scenarioFootprint } from './analysisComparison.js'
import { comparisonCurve, createComparisonJobs } from './analysisComparisonJobs.js'

const frame = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
  else setTimeout(resolve, 0)
})

export function useAnalysisCompare(props) {
  const mode = ref('overlay'), overlays = ref([]), baselineKey = ref(''), profiles = ref({})
  const scanSourceKey = ref(props.currentKey), scanRole = ref(''), scan = ref(null), scanDetail = ref(null)
  const scanSourceMembers = ref(props.current?.members ?? [])
  const metric = ref('practicalDps'), selectedCell = ref(''), loading = ref(false), progress = ref({ completed: 0, total: 0, label: '' })
  const error = ref(''), generation = ref(0), overlayFresh = ref(true)
  let scanLoad = 0
  const jobs = createComparisonJobs({ frame, onProgress: value => { progress.value = value } })
  const sources = computed(() => props.sources.filter(item => ['draft', 'plan', 'preset', 'variant'].includes(item.source)))
  const sourceByKey = key => sources.value.find(item => item.key === key)
  const baseline = computed(() => overlays.value.find(item => item.key === baselineKey.value))
  const scanSource = computed(() => sourceByKey(scanSourceKey.value))
  const scanMembers = computed(() => scan.value?.sourceKey === scanSourceKey.value ? scan.value.members : scanSourceMembers.value)
  const scanMemberName = computed(() => scanMembers.value.find(item => item.key === scanRole.value)?.name ?? '角色未记录')
  const scanBaseMetrics = computed(() => scan.value?.baseMetrics ?? {})
  const scanBaseRow = computed(() => scan.value?.rows.find(item => item.member.chain === scan.value.profile[scanRole.value]?.chain
    && item.member.weapon === scan.value.profile[scanRole.value]?.weapon))
  const scanSelected = computed(() => scan.value?.rows.find(item => item.key === selectedCell.value) ?? null)
  const overlayRows = computed(() => {
    const rows = overlays.value.filter(item => item.snapshot)
    const first = rows.find(item => item.key === baselineKey.value)?.snapshot.input
    const baseValue = rows.find(item => item.key === baselineKey.value)?.metrics?.[metric.value]
    return rows.map(item => ({ ...item, mismatch: scenarioFootprint(first) !== scenarioFootprint(item.snapshot.input),
      delta: Number.isFinite(baseValue) && baseValue !== 0 ? (item.metrics[metric.value] - baseValue) / Math.abs(baseValue) : null }))
  })
  const overlayRange = computed(() => ({ start: 0, end: Math.max(0, ...overlayRows.value.map(item => item.curve.duration ?? 0)) }))
  const comparisonSeries = computed(() => overlayRows.value.map(item => ({ key: item.key, name: item.name, points: item.curve.points, baseline: 0, holdEnd: false })))
  const scanMatrix = computed(() => new Map((scan.value?.rows ?? []).map(item => [`${item.member.chain}:${item.member.weapon}`, item])))

  function profileFor(source) {
    return profiles.value[source.key] ?? profileOf(source.snapshot.input, source.snapshot.members)
  }
  function reset() {
    generation.value++
    loading.value = false
    overlays.value = []
    scan.value = null
    scanDetail.value = null
    selectedCell.value = ''
    baselineKey.value = ''
    profiles.value = {}
    overlayFresh.value = true
    const current = sourceByKey(props.currentKey)
    if (current && props.current) {
      const source = { ...current, snapshot: props.current }
      const profile = profileOf(props.current.input, props.current.members)
      profiles.value = { [current.key]: profile }
      overlays.value = [{ key: current.key, source, profile }]
      baselineKey.value = current.key
    }
    scanSourceKey.value = props.currentKey
    scanLoad++
    scanSourceMembers.value = props.current?.members ?? []
    const member = props.current?.members.find(item => item.slot === 'main') ?? props.current?.members[0]
    scanRole.value = member?.key ?? ''
    error.value = ''
    jobs.reset()
  }
  async function loadScanSource(key) {
    const token = ++scanLoad
    scan.value = null
    scanDetail.value = null
    selectedCell.value = ''
    const source = sourceByKey(key)
    let snapshot = source?.snapshot
    if (!snapshot && source) snapshot = key === props.currentKey && props.current ? props.current : await props.snapshotFor?.(key)
    if (token !== scanLoad) return
    scanSourceMembers.value = snapshot?.members ?? []
    const member = snapshot?.members?.find(item => item.slot === 'main') ?? snapshot?.members?.[0]
    scanRole.value = member?.key ?? ''
  }
  watch(() => props.currentKey, reset, { immediate: true })
  watch(scanSourceKey, key => { loadScanSource(key) })
  watch(sources, () => {
    const available = new Set(sources.value.map(item => item.key))
    if (overlays.value.some(item => !available.has(item.key) && item.source.source !== 'variant')) reset()
    if (!available.has(scanSourceKey.value)) {
      scanSourceKey.value = props.currentKey
      scanLoad++
      loadScanSource(props.currentKey)
    }
  })
  watch(() => props.active, active => { if (!active) reset() })
  watch(() => props.draftVersion, (next, previous) => { if (next !== previous && props.active) reset() })

  async function resolveSource(key) {
    const source = sourceByKey(key)
    if (!source) return null
    if (source.snapshot) return source
    const snapshot = await props.snapshotFor?.(key)
    return snapshot ? { ...source, snapshot } : null
  }
  async function addSource(key) {
    const source = await resolveSource(key)
    if (!source || overlays.value.some(item => item.source.key === key && !item.source.isVariant)) return
    if (overlays.value.length >= ANALYSIS_OVERLAY_LIMIT) { error.value = `最多叠加 ${ANALYSIS_OVERLAY_LIMIT} 条曲线。`; return }
    overlays.value = [...overlays.value, { key: `${key}:profile:${overlays.value.length + 1}`, source, profile: profileFor(source) }]
    error.value = ''
  }
  function removeOverlay(key) {
    overlays.value = overlays.value.filter(item => item.key !== key)
    if (baselineKey.value === key) baselineKey.value = overlays.value[0]?.key ?? ''
  }
  function setProfile(entryKey, memberKey, field, value) {
    overlayFresh.value = false
    overlays.value = overlays.value.map(entry => entry.key === entryKey
      ? { ...entry, profile: { ...entry.profile, [memberKey]: { ...entry.profile[memberKey], [field]: Number(value) } }, snapshot: null }
      : entry)
  }
  async function runOverlay() {
    if (!overlays.value.length) return
    const runId = generation.value + 1; generation.value = runId; loading.value = true; error.value = ''
    const controller = new AbortController(); progress.value = { completed: 0, total: overlays.value.length, label: '准备方案' }
    try {
      const scenarios = overlays.value.map(entry => ({ ...makeAxisOverlay({ key: entry.source.key, name: entry.source.name, input: entry.source.snapshot.input },
        entry.source.snapshot.members, entry.profile), key: entry.key, sourceKey: entry.source.key }))
      const results = await jobs.run(scenarios, { signal: controller.signal, detail: true,
        isCurrent: () => runId === generation.value && props.active })
      if (runId === generation.value) overlays.value = overlays.value.map(entry => {
        const result = results.find(item => item.key === entry.key)
        return result ? { ...entry, ...result, source: entry.source } : entry
      })
      if (runId === generation.value) overlayFresh.value = true
    } catch (cause) { if (cause.name !== 'AbortError' && runId === generation.value) error.value = cause.message }
    finally { if (runId === generation.value) loading.value = false }
  }
  async function runScan() {
    const role = scanRole.value, runId = generation.value + 1; generation.value = runId
    loading.value = true; error.value = ''; selectedCell.value = ''; scan.value = null; scanDetail.value = null
    progress.value = { completed: 0, total: 0, label: '准备方案' }
    try {
      const source = await resolveSource(scanSourceKey.value)
      if (!source?.snapshot || !role) return
      const profile = profileOf(source.snapshot.input, source.snapshot.members)
      const scenarios = []
      for (const chain of ANALYSIS_CHAINS) for (const weapon of ANALYSIS_WEAPONS) {
        const config = { ...profile, [role]: { ...profile[role], chain, weapon } }
        const variant = makeAxisOverlay({ key: source.key, name: source.name, input: source.snapshot.input }, source.snapshot.members, config)
        scenarios.push({ ...variant, key: `${source.key}:scan:${role}:${chain}:${weapon}`, sourceKey: source.key,
          member: { chain, weapon } })
      }
      progress.value = { completed: 0, total: scenarios.length, label: source.name }
      const rows = await jobs.run(scenarios, { detail: false, isCurrent: () => runId === generation.value && props.active })
      if (runId === generation.value) scan.value = { rows, profile, members: source.snapshot.members,
        baseMetrics: comparisonMetrics(source.snapshot), sourceKey: source.key,
        baseKey: `${source.key}:scan:${role}:${profile[role].chain}:${profile[role].weapon}` }
    } catch (cause) { if (cause.name !== 'AbortError' && runId === generation.value) error.value = cause.message }
    finally { if (runId === generation.value) loading.value = false }
  }
  async function openScanCell(row) {
    if (!row?.input) return
    selectedCell.value = row.key
    const runId = generation.value, signal = new AbortController().signal
    try {
      const [full] = await jobs.run([{ ...row, sourceKey: scan.value.sourceKey }], { detail: true,
        isCurrent: () => runId === generation.value && props.active })
      if (runId === generation.value && full.snapshot) scanDetail.value = full.snapshot
    } catch (cause) { if (cause.name !== 'AbortError') error.value = cause.message }
  }
  function cellDelta(chain, weapon, metricKey = metric.value) {
    const row = scanMatrix.value.get(`${chain}:${weapon}`)
    return relativeDelta(row?.metrics?.[metricKey], scan.value?.baseMetrics?.[metricKey])
  }
  function selectScanCell(chain, weapon) {
    const row = scanMatrix.value.get(`${chain}:${weapon}`)
    if (row) openScanCell(row)
  }
  function addScanToOverlay(row) {
    const snapshot = scanDetail.value
    if (!row || !snapshot || overlays.value.length >= ANALYSIS_OVERLAY_LIMIT) { error.value = `最多叠加 ${ANALYSIS_OVERLAY_LIMIT} 条曲线。`; return }
    const key = `variant:${row.key}`
    const metrics = comparisonMetrics(snapshot)
    const curve = comparisonCurve(snapshot)
    overlays.value = [...overlays.value, { key, name: row.name, source: { key, name: row.name, snapshot, isVariant: true },
      profile: profileOf(snapshot.input, snapshot.members), snapshot, metrics, curve }]
    baselineKey.value ||= overlays.value[0]?.key ?? key
  }
  function viewOverlay(item) { if (item?.snapshot) return item.snapshot }
  function restoreOverlay(item) { if (item?.snapshot) return item.snapshot }
  function cancel() { generation.value++; loading.value = false; jobs.reset() }
  if (getCurrentInstance()) onBeforeUnmount(cancel)
  return { sources, overlays, overlayRows, overlayFresh, baselineKey, addSource, removeOverlay, setProfile, runOverlay,
    scanSourceKey, scanRole, scan, scanDetail, scanMembers, scanMemberName, scanRoleName: scanMemberName, scanBaseMetrics, scanBaseRow, scanMatrix, scanSelected,
    selectedScan: scanSelected, current: computed(() => ({ members: props.current?.members ?? [] })),
    selectedCell, metric, metrics: ANALYSIS_METRICS, loading, progress, error, overlayRange, comparisonSeries,
    runScan, selectScanCell, cellDelta, openScanCell, addScanToOverlay, viewOverlay, restoreOverlay, cancel }
}
