import os from 'node:os'
import sharp from 'sharp'

/**
 * Сжатие загружаемых фото в WebP под целевой размер файла.
 *
 * Как работает:
 *  1. Фото один раз декодируется, поворачивается по EXIF и уменьшается до maxWidth × maxHeight.
 *     Дальше с ним работают как с «сырыми» пикселями без потерь, поэтому JPEG не пережимается много раз.
 *  2. На текущем размере бинарным поиском подбирается САМОЕ ВЫСОКОЕ качество WebP, при котором файл ≤ maxBytes.
 *     Если подходит уже startQuality, фото не портится зря: маленькие и простые снимки остаются почти без потерь.
 *  3. Если файл не влезает даже на minQuality, фото уменьшается по габаритам. Масштаб оценивается по размеру
 *     (размер файла ≈ площади), а не перебирается вслепую. Качество ниже minQuality допускается только на самом
 *     минимальном размере (floorSide), чтобы фото не превращалось в «кашу» раньше времени.
 *  4. Метаданные (EXIF, геопозиция) не сохраняются. Прозрачность PNG сохраняется.
 *
 * Результат всегда WebP. Размер почти всегда ≤ maxBytes; `fits: false` возможен только для экстремальных
 * снимков (чистый шум на минимальном размере), в этом случае возвращается самый маленький из получившихся вариантов.
 */
export type CompressOptions = {
  maxBytes: number
  maxWidth: number
  maxHeight: number
  startQuality: number // с него начинаем: если уже влезло, дальше не сжимаем
  minQuality: number // ниже этого качества сначала уменьшаем габариты
  floorSide?: number // меньше этой длинной стороны уже не уменьшаем (по умолчанию 45% от максимума)
}
export type CompressResult = { buffer: Buffer; width: number; height: number; quality: number; bytes: number; fits: boolean }

const KB = 1024
const PROBES = Math.max(1, Math.min(3, os.availableParallelism?.() ?? 2))
/** Основное фото работы: ~250 КБ. */
export const FULL_IMAGE: CompressOptions = { maxBytes: 250 * KB, maxWidth: 2000, maxHeight: 2000, startQuality: 90, minQuality: 62 }
/** Превью для карточек и каталога. */
export const THUMB_IMAGE: CompressOptions = { maxBytes: 70 * KB, maxWidth: 640, maxHeight: 800, startQuality: 82, minQuality: 55 }

export async function compressToWebp(input: Buffer, o: CompressOptions): Promise<CompressResult> {
  const { data, info } = await sharp(input, { limitInputPixels: 80_000_000 })
    .rotate() // применяет ориентацию из EXIF
    .resize({ width: o.maxWidth, height: o.maxHeight, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true })
  const channels = info.channels
  const base = { data, width: info.width, height: info.height }

  const encode = (px: Buffer, w: number, h: number, quality: number) =>
    sharp(px, { raw: { width: w, height: h, channels } }).webp({ quality, alphaQuality: 80, effort: 4, smartSubsample: true }).toBuffer()

  /**
   * Самое высокое качество из [lo, hi], при котором файл ≤ maxBytes (обычный бинарный поиск, не больше ~5 кодирований).
   * `fits: false`, если не влезает даже lo; тогда возвращается результат на lo, он нужен для оценки масштаба.
   */
  const search = async (px: Buffer, w: number, h: number, lo: number, hi: number) => {
    // быстрый путь: простые и небольшие снимки влезают сразу на максимальном качестве, и больше ничего не нужно
    const top = await encode(px, w, h, hi)
    if (top.length <= o.maxBytes) return { buffer: top, quality: hi, fits: true }
    let best: { buffer: Buffer; quality: number } | null = null
    let smallest: { buffer: Buffer; quality: number } | null = null
    // За раунд кодируем сразу PROBES значений качества параллельно (кодировщик WebP однопоточный, а ядер обычно больше),
    // поэтому диапазон сужается в PROBES+1 раз за раунд: 3 раунда вместо 5 последовательных кодирований.
    for (let a = lo, b = hi - 1; a <= b; ) {
      const span = b - a + 1
      const qs = [...new Set(Array.from({ length: Math.min(PROBES, span) }, (_, i) => a + Math.floor((span * (i + 1)) / (Math.min(PROBES, span) + 1))))]
      const outs = await Promise.all(qs.map(async (q) => ({ quality: q, buffer: await encode(px, w, h, q) })))
      let nextA = a, nextB = b
      for (const o2 of outs) {
        if (!smallest || o2.buffer.length < smallest.buffer.length) smallest = o2
        if (o2.buffer.length <= o.maxBytes) { if (!best || o2.quality > best.quality) best = o2 }
      }
      // верхняя граница: самое низкое качество, которое НЕ влезло и выше найденного
      const bestQ = best ? best.quality : lo - 1
      nextA = Math.max(a, bestQ + 1)
      const failedAbove = outs.filter((x) => x.buffer.length > o.maxBytes && x.quality > bestQ).map((x) => x.quality)
      nextB = failedAbove.length ? Math.min(...failedAbove) - 1 : b
      if (nextA === a && nextB === b) break // защита от зацикливания
      a = nextA; b = nextB
    }
    return best ? { ...best, fits: true } : { ...smallest!, fits: false }
  }

  const floorSide = o.floorSide ?? Math.round(Math.max(o.maxWidth, o.maxHeight) * 0.45)
  let scale = 1
  for (let step = 0; step < 8; step++) {
    const w = Math.max(2, Math.round(base.width * scale)), h = Math.max(2, Math.round(base.height * scale))
    const px = scale === 1 ? base.data : await sharp(base.data, { raw: { width: base.width, height: base.height, channels } }).resize(w, h, { kernel: 'lanczos3' }).raw().toBuffer()
    const atFloor = Math.max(w, h) <= floorSide
    const r = await search(px, w, h, atFloor ? 35 : o.minQuality, o.startQuality)
    if (r.fits || atFloor || step === 7) return { buffer: r.buffer, width: w, height: h, quality: r.quality, bytes: r.buffer.length, fits: r.fits }
    // не влезло даже на минимальном качестве: оцениваем нужный масштаб по размеру файла (≈ площадь) с небольшим запасом
    const next = scale * Math.min(0.9, Math.max(0.5, Math.sqrt(o.maxBytes / r.buffer.length) * 0.95))
    scale = Math.max(next, floorSide / Math.max(base.width, base.height))
  }
  throw new Error('unreachable')
}
