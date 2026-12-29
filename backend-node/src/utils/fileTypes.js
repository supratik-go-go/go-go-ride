// What an uploaded file really is, read from its own bytes, and photos without the hidden details a
// camera adds (GPS place, time, phone model): car and profile photos are public.

const startsWith = (buf, text, at = 0) => buf.subarray(at, at + text.length).equals(Buffer.from(text, 'latin1'))

/** 'jpg' | 'png' | 'webp' | 'pdf', or null for anything else. */
export function fileType(buf) {
  if (startsWith(buf, '\xff\xd8\xff')) return 'jpg'
  if (startsWith(buf, '\x89PNG\r\n\x1a\n')) return 'png'
  if (startsWith(buf, 'RIFF') && startsWith(buf, 'WEBP', 8)) return 'webp'
  // Some programs write a few bytes before the PDF mark; readers accept it in the first 1024.
  if (buf.subarray(0, 1024).includes('%PDF-')) return 'pdf'
  return null
}

/** The same picture without its hidden details. A file that can't be taken apart is returned as it came. */
export function cleanPhoto(buf, type) {
  try {
    if (type === 'jpg') return cleanJpeg(buf)
    if (type === 'png') return cleanPng(buf)
    if (type === 'webp') return cleanWebp(buf)
  } catch {
    /* a damaged photo: keep it, the phone shows what it can */
  }
  return buf
}

// ---------------------------------------------------------------- JPEG

const EXIF = 'Exif\0\0'

/** Exif orientation (1-8), so a photo taken sideways still shows upright without its other details. */
function orientationOf(exif) {
  const tiff = exif.subarray(EXIF.length)
  const little = startsWith(tiff, 'II')
  const u16 = (at) => (little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at))
  const u32 = (at) => (little ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at))
  const first = u32(4)
  for (let i = 0; i < u16(first); i += 1) {
    const entry = first + 2 + i * 12
    if (u16(entry) === 0x0112) return u16(entry + 8)
  }
  return 1
}

/** An Exif block with the orientation and nothing else. */
function orientationBlock(orientation) {
  const tiff = Buffer.alloc(26)
  tiff.write('MM', 0, 'latin1')
  tiff.writeUInt16BE(42, 2)
  tiff.writeUInt32BE(8, 4) // the list of tags starts right after this header
  tiff.writeUInt16BE(1, 8) // one tag
  tiff.writeUInt16BE(0x0112, 10) // orientation
  tiff.writeUInt16BE(3, 12) // a 16-bit number
  tiff.writeUInt32BE(1, 14) // one of them
  tiff.writeUInt16BE(orientation, 18)
  const body = Buffer.concat([Buffer.from(EXIF, 'latin1'), tiff])
  const head = Buffer.from([0xff, 0xe1, 0, 0])
  head.writeUInt16BE(body.length + 2, 2)
  return Buffer.concat([head, body])
}

// Kept: APP0 (JFIF), the colour profile in APP2 and Adobe's colour note in APP14. Everything else in
// APP1-APP15 and comments goes, and so does what phones add after the end of the picture.
function keepSegment(marker, data) {
  if (marker === 0xfe) return false
  if (marker < 0xe1 || marker > 0xef) return true
  if (marker === 0xe2) return startsWith(data, 'ICC_PROFILE\0')
  return marker === 0xee
}

function cleanJpeg(buf) {
  const out = [buf.subarray(0, 2)]
  let orientation = 1
  let at = 2
  while (at < buf.length) {
    if (buf[at] !== 0xff) throw new Error('not a JPEG marker')
    const marker = buf[at + 1]
    if (marker === 0xff) {
      at += 1 // padding
      continue
    }
    if (marker === 0xd9) break
    const end = at + 2 + buf.readUInt16BE(at + 2)
    const data = buf.subarray(at + 4, end)
    if (marker === 0xe1 && startsWith(data, EXIF)) {
      try {
        orientation = orientationOf(data)
      } catch {
        /* unreadable details: they go anyway */
      }
    }
    if (keepSegment(marker, data)) out.push(buf.subarray(at, end))
    at = end
    if (marker !== 0xda) continue
    // The picture itself runs to the next real marker: ff00 and ffd0-ffd7 belong to it.
    let next = at
    while (next < buf.length - 1 && !(buf[next] === 0xff && buf[next + 1] !== 0 && buf[next + 1] !== 0xff && (buf[next + 1] < 0xd0 || buf[next + 1] > 0xd7))) next += 1
    if (next >= buf.length - 1) next = buf.length // cut off before its end: keep what there is
    out.push(buf.subarray(at, next))
    at = next
  }
  if (orientation > 1 && orientation <= 8) out.splice(1, 0, orientationBlock(orientation))
  out.push(Buffer.from([0xff, 0xd9]))
  return Buffer.concat(out)
}

// ---------------------------------------------------------------- PNG and WEBP

const PNG_DETAILS = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'])

function cleanPng(buf) {
  const out = [buf.subarray(0, 8)]
  for (let at = 8; at < buf.length; ) {
    const end = at + 12 + buf.readUInt32BE(at)
    const name = buf.toString('latin1', at + 4, at + 8)
    if (!PNG_DETAILS.has(name)) out.push(buf.subarray(at, end))
    if (name === 'IEND') break
    at = end
  }
  return Buffer.concat(out)
}

function cleanWebp(buf) {
  const out = []
  for (let at = 12; at + 8 <= buf.length; ) {
    const name = buf.toString('latin1', at, at + 4)
    const size = buf.readUInt32LE(at + 4)
    const end = at + 8 + size + (size % 2)
    if (name !== 'EXIF' && name !== 'XMP ') {
      const chunk = Buffer.from(buf.subarray(at, end))
      // The flags in the header say which details follow: 0x08 Exif, 0x04 XMP.
      if (name === 'VP8X') chunk[8] &= ~0x0c
      out.push(chunk)
    }
    at = end
  }
  const body = Buffer.concat(out)
  const head = Buffer.from('RIFF\0\0\0\0WEBP', 'latin1')
  head.writeUInt32LE(body.length + 4, 4)
  return Buffer.concat([head, body])
}
