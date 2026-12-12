// Минимальный потоковый ZIP-писатель (метод «stored», без сжатия: webp и так сжат). Без внешних библиотек.
// Один файл в памяти за раз. Ограничения формата без ZIP64: файл и архив < 4 ГБ, записей <= 65535.

const TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
  return t
})()

export function crc32(buf: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export const MAX_ZIP_ENTRIES = 65000

/** load может вернуть null: файл исчез во время копирования, запись пропускается. */
export type ZipEntry = { name: string; load: () => Promise<Buffer | null> }

function dosDateTime(d: Date) {
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)
  const date = (Math.max(d.getFullYear(), 1980) - 1980) << 9 | ((d.getMonth() + 1) << 5) | d.getDate()
  return { time, date }
}

export function zipStream(entries: ZipEntry[], when = new Date()): ReadableStream<Uint8Array> {
  if (entries.length > MAX_ZIP_ENTRIES) throw new Error('Слишком много файлов для ZIP')
  const { time, date } = dosDateTime(when)
  const central: Buffer[] = []
  let offset = 0
  let i = 0
  return new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      while (i < entries.length) {
        const e = entries[i++]
        const data = await e.load()
        if (!data) continue
        if (data.length >= 0xffffffff || offset >= 0xffffffff) throw new Error('Архив слишком большой для ZIP без ZIP64')
        const name = Buffer.from(e.name, 'utf8')
        const crc = crc32(data)

        const lh = Buffer.alloc(30)
        lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6) // UTF-8 в именах
        lh.writeUInt16LE(0, 8); lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12)
        lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22)
        lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28)

        const cd = Buffer.alloc(46)
        cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(0x0800, 8)
        cd.writeUInt16LE(0, 10); cd.writeUInt16LE(time, 12); cd.writeUInt16LE(date, 14)
        cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(data.length, 24)
        cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(offset, 42)
        central.push(cd, name)

        offset += lh.length + name.length + data.length
        ctrl.enqueue(lh); ctrl.enqueue(name); ctrl.enqueue(data)
        return
      }
      const cdBuf = Buffer.concat(central)
      const count = central.length / 2
      const end = Buffer.alloc(22)
      end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10)
      end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(offset, 16)
      ctrl.enqueue(cdBuf); ctrl.enqueue(end)
      ctrl.close()
    },
  })
}
