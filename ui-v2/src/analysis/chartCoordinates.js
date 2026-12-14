export function timelinePercent(time, { start, end }) {
  if (start === end) return 50
  return Math.max(0, Math.min(100, 100 * (time - start) / (end - start)))
}

export function timelineTicks({ start, end }, count = 6) {
  if (start === end) return [start]
  return Array.from({ length: count + 1 }, (_, index) => start + (end - start) * index / count)
}

export function drawCumulativeChart(canvas, { range, lines, ticks, layerTicks, resources }) {
  const { clientWidth: width, clientHeight: height } = canvas
  const context = canvas.getContext('2d')
  if (!context || !width || !height) return
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  const styles = getComputedStyle(canvas)
  const color = name => styles.getPropertyValue(name).trim() || styles.color
  const x = time => timelinePercent(time, range) / 100 * width
  const y = (value, scale) => height - ((value - scale[0]) / (scale.at(-1) - scale[0])) * height
  context.strokeStyle = color('--line')
  context.lineWidth = 1
  for (const tick of ticks) {
    const py = Math.min(height - .5, Math.max(.5, y(tick, ticks)))
    context.beginPath()
    context.moveTo(0, py)
    context.lineTo(width, py)
    context.stroke()
  }
  for (const tick of timelineTicks(range).slice(1, -1)) {
    context.beginPath()
    context.moveTo(x(tick), 0)
    context.lineTo(x(tick), height)
    context.stroke()
  }
  function stepLine(points, baseline, scale, stroke, holdEnd, fill = false) {
    const begin = x(range.start), end = holdEnd ? x(range.end) : x(points.at(-1).t)
    let previous = baseline
    context.beginPath()
    context.moveTo(begin, y(previous, scale))
    for (const point of points) {
      context.lineTo(x(point.t), y(previous, scale))
      context.lineTo(x(point.t), y(point.cum, scale))
      previous = point.cum
    }
    context.lineTo(end, y(previous, scale))
    if (fill) {
      context.save()
      context.lineTo(end, y(0, scale))
      context.lineTo(begin, y(0, scale))
      context.closePath()
      context.fillStyle = stroke
      context.globalAlpha = .12
      context.fill()
      context.restore()
    } else {
      context.strokeStyle = stroke
      context.stroke()
    }
  }
  for (const [index, line] of lines.entries()) {
    const stroke = color(`--analysis-series-${index}`)
    const baseline = line.baseline ?? 0
    if (lines.length === 1) stepLine(line.points, baseline, ticks, stroke, line.holdEnd, true)
    context.lineWidth = lines.length === 1 ? 2.25 : 1.75
    context.setLineDash(lines.length === 1 ? [] : [[], [8, 3], [3, 3], [9, 3, 2, 3]][index])
    stepLine(line.points, baseline, ticks, stroke, line.holdEnd)
    if (!line.holdEnd && line.points.length) {
      const last = line.points.at(-1)
      context.beginPath()
      context.arc(x(last.t), y(last.cum, ticks), 3, 0, Math.PI * 2)
      context.fillStyle = stroke
      context.fill()
    }
  }
  if (layerTicks.length) for (const [key, labelColor] of [['yan', '--warning'], ['embers', '--danger']]) {
    const points = resources.filter(point => Number.isFinite(point[key])).map(point => ({ t: point.t, cum: point[key] }))
    if (!points.length) continue
    context.lineWidth = 1.25
    context.setLineDash(key === 'yan' ? [4, 3] : [2, 3])
    const first = points[0]
    // Only plot sampled resource values from the first real observation.
    context.beginPath()
    context.moveTo(x(first.t), y(first.cum, layerTicks))
    let value = first.cum
    for (const point of points.slice(1)) {
      context.lineTo(x(point.t), y(value, layerTicks))
      context.lineTo(x(point.t), y(point.cum, layerTicks))
      value = point.cum
    }
    context.strokeStyle = color(labelColor)
    context.stroke()
  }
  context.setLineDash([])
}
