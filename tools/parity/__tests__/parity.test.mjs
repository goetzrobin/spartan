import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collectTags, layerOf, parseTraces, score, summarize } from '../parity.mjs';

const markdown = [
	'## PopoverRoot.test.tsx',
	'### focus management',
	'1. `root-1` **opens on click** (model + browser)',
	'2. `root-2` **closes on Escape** (model)',
	'3. `root-3` **a nested menu stays open** (tree + browser; waits for the menu rewrite)',
	'## Siblings and nesting (tree)',
	'4. `ngp-4` **opening a nested popover keeps the outer one open**',
	'## Not applicable',
	'5. `root-5` **React strict mode renders twice** (react-only)',
].join('\n');

describe('parity scoreboard', () => {
	it('reads ids, layers, areas and what is out of scope', () => {
		const traces = parseTraces(markdown);
		assert.deepEqual(
			traces.map((trace) => [trace.id, trace.layers.join('+'), trace.status]),
			[
				['root-1', 'model+browser', 'open'],
				['root-2', 'model', 'open'],
				['root-3', 'tree+browser', 'waits'],
				['ngp-4', 'tree', 'open'],
				['root-5', 'model', 'out'],
			],
		);
		assert.throws(() => parseTraces('1. `root-1` **opens** (model) 2. `root-2` **closes** (model)'), /1 trace items/);
		assert.equal(traces[0]?.area, 'PopoverRoot.test.tsx › focus management');
	});

	it('takes the layer of a test from where its file lives', () => {
		assert.equal(layerOf('libs/brain/popover-next/src/lib/model/x.spec.ts'), 'model');
		assert.equal(layerOf('libs/brain/popover-next/src/lib/overlay-tree/x.spec.ts'), 'tree');
		assert.equal(layerOf('apps/ui-e2e/src/popover-next/x.spec.ts'), 'browser');
		assert.equal(layerOf('libs/brain/popover-next/src/lib/x.server.spec.ts'), 'server');
	});

	it('counts a trace as done only when every layer it needs has a test', () => {
		const files = {
			'lib/model/a.spec.ts': "it('opens [root-1, root-2]')",
			'apps/ui-e2e/b.spec.ts': "test('nested [ngp-4]')",
		};
		const tags = collectTags(Object.keys(files), (file) => files[file]);
		const results = score(parseTraces(markdown), tags);
		assert.deepEqual(
			results.map((result) => [result.id, result.result]),
			[
				['root-1', 'partial'],
				['root-2', 'done'],
				['root-3', 'waits'],
				['ngp-4', 'partial'],
				['root-5', 'out'],
			],
		);
		assert.deepEqual(summarize(results).total, { done: 1, partial: 2, open: 0, waits: 1 });
	});

	it('fails on a tag that names no trace, so tags cannot go stale', () => {
		const tags = collectTags(['a.spec.ts'], () => "it('x [root-99]')");
		assert.throws(() => score(parseTraces(markdown), tags), /Unknown trace ids in tests: root-99/);
	});
});
