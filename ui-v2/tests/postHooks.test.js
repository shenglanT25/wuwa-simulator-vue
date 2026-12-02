import assert from 'node:assert/strict'
import test from 'node:test'
import { factorySource } from '../build/factorySource.js'
import { legacySources, sliceEngine } from '../build/legacySource.js'

function postCall(source, method) {
  const calls = [...source.matchAll(new RegExp(`\\bMech\\.${method}\\(_mech, ev, sd, _tEv,[\\s\\S]*?\\}\\);`, 'g'))]
  assert.equal(calls.length, 1, `实际轴计算应有唯一 Mech.${method} 调用`)
  return calls[0][0]
}

test('焰光插桩只给 post 增加观测字段，保留 post 与 postAny 的真实附加通道', () => {
  const sources = legacySources()
  const original = sliceEngine(sources.body)
  const instrumented = factorySource(sources)
  const post = postCall(instrumented, 'post')
  assert.match(post, /\bblaze: _blaze,/)
  assert.equal(post.replace('blaze: _blaze, ', ''), postCall(original, 'post'))
  assert.equal(postCall(instrumented, 'postAny'), postCall(original, 'postAny'))
  for (const method of ['post', 'postAny']) {
    assert.match(postCall(instrumented, method), /applied: appliedEffects, appliedNow: \(_ap && _ap\.appliedNow\) \|\| null/)
  }
})
