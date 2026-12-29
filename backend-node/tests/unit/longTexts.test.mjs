// The server is one program: a text that takes seconds to check stops the app for everyone.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bestStops, splitTrip } from '../../src/services/voiceSearch.js'
import { float } from '../../src/validation/pyfields.js'
import { email } from '../../src/validation/validate.js'

const LONG = 900_000 // a request may be 1 MB
function quick(what, limit, work) {
  const start = performance.now()
  const result = work()
  const ms = performance.now() - start
  assert.ok(ms < limit, `${what} took ${Math.round(ms)} ms`)
  return result
}

test('a very long number is refused at once', () => {
  assert.ok(quick('number', 300, () => float().check(`${'1'.repeat(LONG)}x`)).error)
})

test('numbers are read as before', () => {
  for (const [text, value] of [['4', 4], ['4.', 4], ['4.5', 4.5], ['.5', 0.5], ['-3.25', -3.25], ['+1e3', 1000], ['2.5E-1', 0.25]]) assert.deepEqual(float().check(text), { value })
  for (const text of ['', '.', '1.2.3', '1e', 'e5', '4 5', '--1']) assert.ok(float().check(text).error, text)
})

test('a very long email is refused at once', () => {
  for (const text of [`a@${'.'.repeat(LONG)}@`, `a@${'a.'.repeat(LONG / 2)}`, `${'a'.repeat(LONG)}@b.co`]) {
    assert.equal(quick('email', 300, () => email.safeParse(text)).success, false)
  }
  assert.equal(email.safeParse(' someone@example.com ').data, 'someone@example.com')
})

test('voice search stays quick with every stop of the live list', () => {
  const letters = (i) => String.fromCharCode(97 + (i % 26), 97 + ((i * 7) % 26), 97 + (Math.floor(i / 26) % 26))
  const stops = Array.from({ length: 6200 }, (_, i) => ({ id: i, name: `${letters(i)}pur ${letters(i * 3)} More`, otherName: '' }))
  stops.push({ id: 'howrah', name: 'Howrah Station', otherName: 'হাওড়া' })
  assert.equal(bestStops('haora', stops)[0].id, 'howrah')
  // Five guesses, two places each, as long as the server accepts.
  quick('voice search', 2500, () => {
    for (let i = 0; i < 5; i++) {
      const { from, to } = splitTrip(`from ${'howrah maidan '.repeat(7)} to ${'esplanade '.repeat(9)}`)
      bestStops(from, stops)
      bestStops(to, stops)
    }
  })
})
