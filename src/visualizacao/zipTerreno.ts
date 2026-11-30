/** ZIP sem compressão, UTF-8, CRC32, sem dependência nem servidor. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const b of bytes) {
    crc ^= b
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}
export function criarZip(arquivos: Record<string, string>): Uint8Array<ArrayBuffer> {
  const cod = new TextEncoder()
  const locais: Uint8Array[] = [], centrais: Uint8Array[] = []
  let offset = 0, tamCentral = 0
  const agora = new Date()
  const data = ((Math.max(1980, agora.getFullYear()) - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate()
  const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1)
  for (const [nome, texto] of Object.entries(arquivos)) {
    const n = cod.encode(nome), bytes = cod.encode(texto), crc = crc32(bytes)
    const local = new Uint8Array(30 + n.length), l = new DataView(local.buffer)
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true)
    l.setUint16(10, hora, true); l.setUint16(12, data, true); l.setUint32(14, crc, true)
    l.setUint32(18, bytes.length, true); l.setUint32(22, bytes.length, true); l.setUint16(26, n.length, true)
    local.set(n, 30)
    const central = new Uint8Array(46 + n.length), c = new DataView(central.buffer)
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true)
    c.setUint16(12, hora, true); c.setUint16(14, data, true); c.setUint32(16, crc, true)
    c.setUint32(20, bytes.length, true); c.setUint32(24, bytes.length, true); c.setUint16(28, n.length, true)
    c.setUint32(42, offset, true); central.set(n, 46)
    locais.push(local, bytes); centrais.push(central); offset += local.length + bytes.length; tamCentral += central.length
  }
  const fim = new Uint8Array(22), f = new DataView(fim.buffer)
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, centrais.length, true); f.setUint16(10, centrais.length, true)
  f.setUint32(12, tamCentral, true); f.setUint32(16, offset, true)
  const resultado = new Uint8Array(offset + tamCentral + fim.length)
  let i = 0
  for (const p of [...locais, ...centrais, fim]) { resultado.set(p, i); i += p.length }
  return resultado
}
