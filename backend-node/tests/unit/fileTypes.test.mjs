// Uploaded files: what they really are, and photos without the place and time the camera wrote in.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPhoto, fileType } from '../../src/utils/fileTypes.js'

const text = (s) => Buffer.from(s, 'latin1')
const segment = (marker, data) => {
  const head = Buffer.from([0xff, marker, 0, 0])
  head.writeUInt16BE(data.length + 2, 2)
  return Buffer.concat([head, data])
}

/** An Exif block with an orientation (little endian, as most phones write it) and a "GPS" text. */
function exif(orientation) {
  const tiff = Buffer.alloc(26)
  tiff.write('II', 0, 'latin1')
  tiff.writeUInt16LE(42, 2)
  tiff.writeUInt32LE(8, 4)
  tiff.writeUInt16LE(1, 8)
  tiff.writeUInt16LE(0x0112, 10)
  tiff.writeUInt16LE(3, 12)
  tiff.writeUInt32LE(1, 14)
  tiff.writeUInt16LE(orientation, 18)
  return Buffer.concat([text('Exif\0\0'), tiff, text('GPS 22.6 N 88.3 E')])
}

const START = Buffer.from([0xff, 0xd8])
const END = Buffer.from([0xff, 0xd9])
const JFIF = segment(0xe0, text('JFIF\0\x01\x01\0\0\x01\0\x01\0\0'))
const TABLE = segment(0xdb, Buffer.alloc(65, 1))
// Picture data with a stuffed ff00 and a restart mark inside, which are not the end of it.
const SCAN = Buffer.concat([segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([1, 2, 0xff, 0, 3, 0xff, 0xd0, 4, 5])])
const jpeg = (...details) => Buffer.concat([START, JFIF, ...details, TABLE, SCAN, END])

test('fileType reads the bytes, not the name', () => {
  assert.equal(fileType(jpeg()), 'jpg')
  assert.equal(fileType(text('\x89PNG\r\n\x1a\n....')), 'png')
  assert.equal(fileType(text('RIFF\x10\0\0\0WEBPVP8 ')), 'webp')
  assert.equal(fileType(text('RIFF\x10\0\0\0WAVEfmt ')), null)
  assert.equal(fileType(text('%PDF-1.7')), 'pdf')
  assert.equal(fileType(text('<html><script>alert(1)</script></html>')), null)
  assert.equal(fileType(Buffer.alloc(0)), null)
})

test('a JPEG loses place, time, notes and what follows the picture', () => {
  const secret = [segment(0xe1, exif(1)), segment(0xe1, text('http://ns.adobe.com/xap/1.0/\0GPS')), segment(0xed, text('Photoshop 3.0 GPS')), segment(0xfe, text('GPS note'))]
  const photo = Buffer.concat([jpeg(...secret), text('second picture with GPS')])
  const clean = cleanPhoto(photo, 'jpg')
  assert.equal(clean.includes('GPS'), false)
  assert.deepEqual(clean, jpeg())
})

test('a sideways JPEG stays the right way up', () => {
  const clean = cleanPhoto(jpeg(segment(0xe1, exif(6))), 'jpg')
  assert.equal(clean.includes('GPS'), false)
  const at = clean.indexOf('Exif\0\0')
  assert.ok(at > 0)
  assert.equal(clean.readUInt16BE(at + 6 + 18), 6)
  // Cleaning it again changes nothing.
  assert.deepEqual(cleanPhoto(clean, 'jpg'), clean)
})

test('the colour profile stays', () => {
  const profile = segment(0xe2, text('ICC_PROFILE\0\x01\x01colours'))
  assert.deepEqual(cleanPhoto(jpeg(profile, segment(0xe2, text('MPF\0GPS'))), 'jpg'), jpeg(profile))
})

test('a damaged photo is kept as it came', () => {
  const broken = Buffer.concat([START, text('not a segment')])
  assert.equal(cleanPhoto(broken, 'jpg'), broken)
})

test('PNG and WEBP lose their hidden details', () => {
  const chunk = (name, data) => {
    const size = Buffer.alloc(4)
    size.writeUInt32BE(data.length)
    return Buffer.concat([size, text(name), data, Buffer.alloc(4)])
  }
  const png = (...more) => Buffer.concat([text('\x89PNG\r\n\x1a\n'), chunk('IHDR', Buffer.alloc(13)), ...more, chunk('IDAT', text('pixels')), chunk('IEND', Buffer.alloc(0))])
  assert.deepEqual(cleanPhoto(png(chunk('eXIf', text('GPS')), chunk('tEXt', text('Comment\0GPS'))), 'png'), png())

  const riff = (name, data) => {
    const size = Buffer.alloc(4)
    size.writeUInt32LE(data.length)
    return Buffer.concat([text(name), size, data, Buffer.alloc(data.length % 2)])
  }
  const webp = (flags, ...more) => {
    const body = Buffer.concat([text('WEBP'), riff('VP8X', Buffer.from([flags, 0, 0, 0, 1, 0, 0, 1, 0, 0])), riff('VP8 ', text('pixel')), ...more])
    const size = Buffer.alloc(4)
    size.writeUInt32LE(body.length)
    return Buffer.concat([text('RIFF'), size, body])
  }
  assert.deepEqual(cleanPhoto(webp(0x0c, riff('EXIF', text('GPS')), riff('XMP ', text('GPS'))), 'webp'), webp(0))
})
