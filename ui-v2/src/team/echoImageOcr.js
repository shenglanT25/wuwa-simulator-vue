import { createWorker } from 'tesseract.js'
import { detectEchoCardLayoutFromOcr } from './echoImageLayout.js'

const assetUrl = (path, base = globalThis.document?.baseURI) => {
  if (!base) throw new Error('当前环境不支持浏览器 OCR')
  return new URL(`ocr/${path}`, base).href
}

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return { source: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close?.() }
    } catch { /* 回落到 <img> 解码，兼容不支持 createImageBitmap 的 WebView */ }
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.decoding = 'async'
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () => reject(new Error('图片解码失败，请换一张清晰的 PNG、JPG 或 WebP 截图'))
      image.src = url
    })
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('图片尺寸无效')
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, cleanup: () => URL.revokeObjectURL(url) }
  } catch (cause) {
    URL.revokeObjectURL(url)
    throw cause
  }
}

function drawCanvas(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('浏览器无法创建图片画布')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  draw(context)
  return canvas
}

function fullImageCanvas(decoded) {
  // 原图宽度足够时保持 1:1 像素，避免重采样把中文小字糊掉；只有超大图才缩放。
  let scale = 1
  if (decoded.width > 1600) scale = 1600 / decoded.width
  if (decoded.width < 700) scale = Math.min(2, 1200 / decoded.width)
  if (decoded.height * scale > 14000) scale = 14000 / decoded.height
  scale = Math.max(0.25, scale)
  const width = Math.max(1, Math.round(decoded.width * scale))
  const height = Math.max(1, Math.round(decoded.height * scale))
  const canvas = drawCanvas(width, height, context => context.drawImage(decoded.source, 0, 0, width, height))
  return { canvas, scaleX: decoded.width / width, scaleY: decoded.height / height }
}

function cardCanvas(decoded, crop, mono = false) {
  const targetScale = Math.min(3, Math.max(2, 1900 / Math.max(1, crop.width)))
  const width = Math.max(1, Math.round(crop.width * targetScale))
  const height = Math.max(1, Math.round(crop.height * targetScale))
  return drawCanvas(width, height, context => {
    if (mono) context.filter = 'grayscale(1) contrast(1.4) brightness(1.1)'
    context.drawImage(decoded.source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
    context.filter = 'none'
  })
}

export async function recognizeEchoImage(file, { onProgress = () => {} } = {}) {
  if (!file) throw new Error('请选择图片')
  if (!file.type.startsWith('image/')) throw new Error('请选择 PNG、JPG 或 WebP 图片')
  const decoded = await decodeImage(file)
  let worker
  try {
    const stage = fullImageCanvas(decoded)
    let progressOffset = 0
    let progressSpan = 40
    worker = await createWorker('chi_sim', 1, {
      workerPath: assetUrl('worker.min.js'),
      langPath: assetUrl('').replace(/\/$/, ''),
      corePath: assetUrl('core').replace(/\/$/, ''),
      cacheMethod: 'none',
      logger: message => {
        if (message.status === 'recognizing text') {
          onProgress(Math.min(100, Math.round(progressOffset + message.progress * progressSpan)))
        }
      },
    })
    await worker.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '3' })
    const full = await worker.recognize(stage.canvas, {}, { text: true, tsv: true })
    const layout = detectEchoCardLayoutFromOcr(full.data.tsv ?? '', stage.canvas.width, stage.canvas.height)
    const cardTexts = []
    if (layout.cards.length) {
      await worker.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' })
      const passCount = layout.cards.length * 2
      progressOffset = 40
      progressSpan = 60 / passCount
      for (const card of layout.cards) {
        const crop = card.crop
        const x = Math.max(0, Math.floor(crop.x * stage.scaleX))
        const y = Math.max(0, Math.floor(crop.y * stage.scaleY))
        const rect = {
          x, y,
          width: Math.max(1, Math.min(decoded.width - x, Math.ceil(crop.width * stage.scaleX))),
          height: Math.max(1, Math.min(decoded.height - y, Math.ceil(crop.height * stage.scaleY))),
        }
        const color = await worker.recognize(cardCanvas(decoded, rect, false), {}, { text: true })
        progressOffset += progressSpan
        const mono = await worker.recognize(cardCanvas(decoded, rect, true), {}, { text: true })
        progressOffset += progressSpan
        cardTexts.push({ text: color.data.text ?? '', altText: mono.data.text ?? '', fullText: card.text ?? '' })
      }
      onProgress(100)
    }
    return {
      text: full.data.text ?? '',
      tsv: full.data.tsv ?? '',
      width: decoded.width,
      height: decoded.height,
      cardTexts,
      cardLayout: layout,
    }
  } finally {
    if (worker) await worker.terminate()
    decoded.cleanup()
  }
}
