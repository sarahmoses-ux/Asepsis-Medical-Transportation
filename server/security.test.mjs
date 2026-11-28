import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {seal,open,passwordHash,verifyPassword} from './security.mjs'
import {metadata} from './seo.mjs'
import {notificationEnvelope} from './notifications.mjs'

test('authenticated encryption protects submissions and binds them to the reference',()=>{
  const key = randomBytes(32)
  const payload = {pickup:'Synthetic test address',caregiver:false}
  const cipher = seal(payload,key,'ASE-TEST')
  assert.notEqual(cipher,seal(payload,key,'ASE-TEST'))
  assert.deepEqual(open(cipher,key,'ASE-TEST'),payload)
  assert.throws(()=>open(cipher,key,'ASE-OTHER'))
  assert.throws(()=>open(cipher,randomBytes(32),'ASE-TEST'))
})
test('password hashes are salted and verified',()=>{
  const password = 'synthetic password used for testing'
  const hashed = passwordHash(password)
  assert.notEqual(hashed,passwordHash(password))
  assert.equal(verifyPassword(password,hashed),true)
  assert.equal(verifyPassword('incorrect password',hashed),false)
})
test('dynamic metadata escapes content and disallows indexing protected pages',()=>{
  const site={origin:'https://example.test',services:[{slug:'example',title:'A & B',description:'"<test>"'}],locations:[]}
  assert.match(metadata('/services/example',site,true).tags,/A &amp; B/)
  assert.match(metadata('/services/example',site,true).tags,/&quot;&lt;test&gt;&quot;/)
  assert.match(metadata('/admin',site,true).tags,/noindex/)
  assert.equal(metadata('/services/private',site,true).known,false)
})
test('notification envelopes contain only approved event metadata',()=>{
  assert.deepEqual(notificationEnvelope('confirmation','ASE-TEST','passenger'),{event:'confirmation',reference:'ASE-TEST',audience:'passenger'})
  assert.throws(()=>notificationEnvelope('unknown','ASE-TEST','staff'))
})
