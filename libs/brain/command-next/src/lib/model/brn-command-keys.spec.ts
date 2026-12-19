import { describe, expect, it } from 'vitest';
import { brnCommandGroupTarget, brnCommandKeyAction } from './brn-command-keys';
import type { BrnCommandKeyPress } from './brn-command-model';
import { CONTEXT } from './brn-command-table-fixture.test';

function key(name: string, modifiers: BrnCommandKeyPress['modifiers'] = []): BrnCommandKeyPress {
	return { key: name, modifiers, composing: false };
}

describe('the cmdk key map', () => {
	it('moves with Control+J/N and Control+K/P only while vim bindings are on', () => {
		for (const name of ['j', 'n']) {
			expect(brnCommandKeyAction(key(name, ['Control']), true)).toEqual({ kind: 'move', move: 'next' });
			expect(brnCommandKeyAction(key(name, ['Control']), false)).toEqual({ kind: 'ignore' });
		}
		for (const name of ['k', 'p']) {
			expect(brnCommandKeyAction(key(name, ['Control']), true)).toEqual({ kind: 'move', move: 'previous' });
			expect(brnCommandKeyAction(key(name, ['Control']), false)).toEqual({ kind: 'ignore' });
		}
		expect(brnCommandKeyAction(key('j'), true)).toEqual({ kind: 'ignore' });
	});

	it('goes to the last and first item with Meta, and jumps groups with Alt', () => {
		expect(brnCommandKeyAction(key('ArrowDown', ['Meta']), true)).toEqual({ kind: 'move', move: 'last' });
		expect(brnCommandKeyAction(key('j', ['Meta', 'Control']), true)).toEqual({ kind: 'move', move: 'last' });
		expect(brnCommandKeyAction(key('p', ['Meta', 'Control']), true)).toEqual({ kind: 'move', move: 'first' });
		expect(brnCommandKeyAction(key('ArrowUp', ['Alt']), true)).toEqual({ kind: 'jump-group', direction: 'up' });
		expect(brnCommandKeyAction(key('n', ['Alt', 'Control']), true)).toEqual({ kind: 'jump-group', direction: 'down' });
	});

	it('leaves Home and End to the text of the input, and ignores a key an IME composes', () => {
		expect(brnCommandKeyAction(key('Home'), true)).toEqual({ kind: 'edit' });
		expect(brnCommandKeyAction(key('End'), true)).toEqual({ kind: 'edit' });
		expect(brnCommandKeyAction({ key: 'Enter', modifiers: [], composing: true }, true)).toEqual({ kind: 'ignore' });
	});
});

describe('the group jump target', () => {
	it('is the first enabled item of the next or previous group, or none outside a group', () => {
		expect(brnCommandGroupTarget(CONTEXT, 'down')?.key).toBe('apple');
		expect(brnCommandGroupTarget({ ...CONTEXT, highlighted: 'apple' }, 'up')?.key).toBe('a');
		expect(brnCommandGroupTarget(CONTEXT, 'up')).toBeNull();
		expect(brnCommandGroupTarget({ ...CONTEXT, highlighted: 'first' }, 'down')).toBeNull();
	});
});
