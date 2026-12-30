import { safeName } from "./bundle.mjs";
// Stored ZIP, UTF-8, flat text entries. Offsets and lengths are bytes.
function crc32(bytes) {
  let value = -1;
  for (const byte of bytes) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit++)
      value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return ~value >>> 0;
}
export function archive(files) {
  if (files.length < 2 || files.length > 5) throw Error("Invalid file count");
  const data = [],
    directory = [],
    enc = new TextEncoder(),
    seen = new Set();
  let offset = 0,
    size = 0;
  for (const file of files) {
    if (
      !safeName(file.name) ||
      seen.has(file.name.toLowerCase()) ||
      !file.text.trim() ||
      file.text.length > 30000
    )
      throw Error("Invalid file");
    seen.add(file.name.toLowerCase());
    const name = enc.encode(file.name),
      bytes = enc.encode(file.text);
    const local = new Uint8Array(30),
      v = new DataView(local.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x800, true);
    v.setUint16(12, 33, true);
    v.setUint32(14, crc32(bytes), true);
    v.setUint32(18, bytes.length, true);
    v.setUint32(22, bytes.length, true);
    v.setUint16(26, name.length, true);
    data.push(local, name, bytes);
    const record = new Uint8Array(46),
      r = new DataView(record.buffer);
    r.setUint32(0, 0x02014b50, true);
    r.setUint16(4, 20, true);
    record.set(local.subarray(4), 6);
    r.setUint32(42, offset, true);
    directory.push(record, name);
    size += record.length + name.length;
    offset += local.length + name.length + bytes.length;
  }
  const end = new Uint8Array(22),
    view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, files.length, true);
  view.setUint16(10, files.length, true);
  view.setUint32(12, size, true);
  view.setUint32(16, offset, true);
  return new Blob([...data, ...directory, end], { type: "application/zip" });
}
