import { runInThisContext } from 'node:vm'
import { legacySources } from './legacySource.js'
import { factorySource } from './factorySource.js'

export default runInThisContext(`(${factorySource(legacySources())})`, { filename: 'legacy-engine.js' })
