import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import {drawClueCard, setCoinRewards} from '../js/clue-card-art.js';

const js = new URL('../js/', import.meta.url);
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const {imports} = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);

test('all games, tutorials, and app controls share one reward art module in the browser', () => {
  const app = readFileSync(new URL('app.js', js), 'utf8');
  const modeSetter = app.match(/\{[^}]*setCoinRewards[^}]*\}\s+from '([^']+)'/)[1];
  const resolve = specifier => new URL(imports['./js/' + specifier.slice(2)] || specifier, js).href;
  for (const file of readdirSync(js).filter(name => name.endsWith('.js'))) {
    const source = readFileSync(new URL(file, js), 'utf8');
    for (const [, specifier] of source.matchAll(/from ['"](\.\/clue-card-art\.js[^'"]*)['"]/g)) {
      assert.equal(resolve(specifier), resolve(modeSetter), file);
    }
  }
});

test('shared reward art switches between a gold coin and the clue card', () => {
  const operations = [];
  const canvas = new Proxy({}, {
    get: (_, name) => () => operations.push(name),
  });
  try {
    setCoinRewards(true);
    drawClueCard(canvas, 10, 20);
    assert.ok(operations.includes('ellipse'));
    assert.ok(!operations.includes('roundRect'));

    operations.length = 0;
    setCoinRewards(false);
    drawClueCard(canvas, 10, 20);
    assert.ok(operations.includes('roundRect'));
    assert.ok(!operations.includes('ellipse'));
  } finally {
    setCoinRewards(false);
  }
});
