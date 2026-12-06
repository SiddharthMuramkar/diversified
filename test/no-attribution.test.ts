import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';

// Everything a user can be shown is built from these folders. The private
// reference library in `resources/` is study material and is never scanned.
const root = join(import.meta.dirname, '..');
const userVisibleFolders = ['app', 'lib'];

const referenceAuthorName = /aswath|damodar/i;
const referenceUniversitySite = /nyu\.edu/i;

function attribution(text: string) {
  return [
    ...(referenceAuthorName.test(text) ? ['names the reference author'] : []),
    ...(referenceUniversitySite.test(text) ? ['links to his university site'] : []),
  ];
}

function userVisibleFiles() {
  return userVisibleFolders.flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative(root, join(entry.parentPath, entry.name))),
  );
}

test('the guard recognises the reference author’s name and links to his university site', () => {
  assert.deepEqual(attribution('Slides by Aswath Damodaran'), ['names the reference author']);
  assert.deepEqual(attribution('author: "DAMODARAN"'), ['names the reference author']);
  assert.deepEqual(attribution('https://pages.stern.nyu.edu/slides/session6.pdf#page=3'), ['links to his university site']);
  assert.deepEqual(attribution('https://people.stern.nyu.edu/adamodar/'), ['names the reference author', 'links to his university site']);
  assert.deepEqual(attribution('At a higher discount rate, a fixed future payment has a lower value today.'), []);
});

test('nothing users can see names or links to the private reference source', () => {
  const files = userVisibleFiles();
  for (const folder of userVisibleFolders) {
    assert.ok(files.some((file) => file.startsWith(`${folder}/`)), `no files were scanned under ${folder}/`);
  }
  assert.ok(!files.some((file) => file.startsWith('resources/')), 'the private reference library must stay out of the scan');

  const found = files.flatMap((file) =>
    attribution(readFileSync(join(root, file), 'utf8')).map((problem) => `${file} ${problem}`),
  );
  assert.deepEqual(found, []);
});
