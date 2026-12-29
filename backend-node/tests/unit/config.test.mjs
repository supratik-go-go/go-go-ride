// The live server's safety switches: only "development" and "test" may turn them off.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const SECRETS = { JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40) }

/** Loads the settings in a fresh process that has only these environment variables. */
function settings(env) {
  const code = "const { config: c } = await import('./src/config.js'); console.log(JSON.stringify({ live: c.isProd, showsCodes: c.echoOtp, problem: c.problem }))"
  const { SystemRoot, PATH } = process.env
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, env: { SystemRoot, PATH, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  return JSON.parse(out)
}

test('the live server', () => assert.deepEqual(settings({ ENVIRONMENT: 'production', ...SECRETS }), { live: true, showsCodes: false, problem: null }))
test('a typing mistake still means live', () => assert.equal(settings({ ENVIRONMENT: 'prodution', ...SECRETS }).live, true))
test('capital letters and spaces do not matter', () => assert.equal(settings({ ENVIRONMENT: ' Development ' }).live, false))
test('no setting at all means live', () => assert.equal(settings(SECRETS).live, true))
test('the live server refuses the sample secrets', () => {
  assert.match(settings({ ENVIRONMENT: 'production' }).problem, /JWT_ACCESS_SECRET/)
  assert.match(settings({ ENVIRONMENT: 'production', JWT_ACCESS_SECRET: SECRETS.JWT_ACCESS_SECRET }).problem, /JWT_REFRESH_SECRET/)
})
test('development needs no secrets', () => assert.deepEqual(settings({ ENVIRONMENT: 'development' }), { live: false, showsCodes: true, problem: null }))
