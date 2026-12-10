import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertFenceMessage, fenceProblems, interpolate } from '../fence-message.mjs';

describe('fence-message grammar', () => {
	it('accepts <what>. <why>. Fix: <step> with a code span', () => {
		assert.deepEqual(
			fenceProblems(
				'The baseline has no entry for lint. A count without a baseline cannot ratchet. Fix: run `pnpm ratchet --update`.',
			),
			[],
		);
	});

	it('accepts source context before the message and indented details after it', () => {
		const message = [
			'ratchet: libs/a.ts:12: 2 counts went up. Counts may only go down. Fix: fix the findings `pnpm ratchet --report` lists.',
			'  lint no-explicit-any [brain]: baseline 1, current 2',
		].join('\n');
		assert.deepEqual(fenceProblems(message), []);
	});

	it('keeps periods inside a code span out of the sentence count', () => {
		assert.deepEqual(
			fenceProblems('`a.b. c.d` is stale. It is generated. Fix: run `pnpm x --map` and commit `x/y.json`.'),
			[],
		);
	});

	it('rejects a message without Fix', () => {
		assert.match(fenceProblems('Something broke. It matters.').join(), /no "Fix: <step>"/);
	});

	it('rejects a message without a why sentence', () => {
		assert.match(fenceProblems('Something broke. Fix: run `x`.').join(), /no separate <why>/);
	});

	it('rejects more than one sentence of what and why', () => {
		assert.match(fenceProblems('One. Two. Three. Fix: run `x`.').join(), /3 sentences/);
	});

	it('rejects a fix step without a code span', () => {
		assert.match(fenceProblems('It broke. It matters. Fix: run the update.').join(), /no code span/);
	});

	it('rejects a fix step of two sentences', () => {
		assert.match(fenceProblems('It broke. It matters. Fix: run `x`. Then commit.').join(), /more than one sentence/);
	});

	it('rejects an unclosed or empty code span and an unindented detail line', () => {
		assert.match(fenceProblems('It broke. It matters. Fix: run `x.').join(), /not closed|no code span/);
		assert.match(fenceProblems('It broke. It matters. Fix: run `x`.\nnext').join(), /not indented/);
	});

	it('throws with every problem named', () => {
		assert.throws(() => assertFenceMessage('broken'), /not a fence message/);
	});

	it('interpolates ESLint placeholders', () => {
		assert.equal(interpolate('"{{name}}" and {{ kind }}'), '"sampleName" and sampleKind');
	});
});
