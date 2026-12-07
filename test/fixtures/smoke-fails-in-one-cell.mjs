// A stand-in smoke script for test/smoke-pilot-matrix.test.ts: it checks it was given an
// origin and a whole cell, and fails only in the stacked phone cell, light, reduced motion.
import assert from 'node:assert/strict';
import {cellFromArgv, cellName} from '../../scripts/smoke-pilot-cell.mjs';

const origin = new URL(process.argv[2]);
assert.equal(origin.hostname, '127.0.0.1');
const cell = cellFromArgv();
assert(cell.viewport && cell.theme && cell.motion, 'the matrix names a whole cell');
assert.notEqual(cellName(cell), '390x844 light reduce', `fixture failure in ${cellName(cell)}`);
console.log(cellName(cell), 'fixture passed');
