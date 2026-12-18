import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { type ColumnName, columns, outcomeOf, type Row, rowOf, starts } from './brn-select-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	closed: {
		'items-changed': 'closed v=banana anchor=b [a b c d e] | - | -',
		'items-changed/orphaned': 'closed v=banana anchor=- [a c] | - | propose null none',
		'value-changed': 'closed v=cherry anchor=c [a b c d] | - | -',
		'value-changed/cleared': 'closed v=null anchor=- [a b c d] | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'open v=banana anchor=b [a b c d] wanted mouse held align=item | - | start selection-guard 400',
		'popup-opened/touch':
			'open v=banana anchor=b [a b c d] wanted touch released align=trigger | - | start selection-guard 400',
		'popup-opened/keyboard':
			'open v=banana anchor=b [a b c d] wanted keyboard released align=item | - | start selection-guard 400',
		'popup-closed': 'same | - | -',
		'popup-closed/focus-out': 'same | - | -',
		'popup-hidden': 'same | - | -',
		'selection-guard-elapsed': 'same | - | -',
		'press-released': 'same | - | -',
		'press-released/popup': 'same | - | -',
		'trigger-focused': 'closed v=banana anchor=b [a b c d] wanted | - | -',
		'focus-left': 'same | - | -',
		typed: 'closed v=banana anchor=b [a b c d] typing="c" | - | propose cherry none',
		'typed/space': 'same | - | -',
		'typed/read-only': 'same | - | -',
		'typed/disabled': 'same | - | -',
		'item-pointer-down': 'same | - | -',
		'item-dragged': 'same | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | - | -',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | - | -',
		'item-clicked/read-only': 'same | - | -',
		'list-scrolled': 'same | - | -',
		'arrow-hovered': 'same | - | -',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left': 'same | - | -',
		'scroll-tick-elapsed': 'same | - | -',
		'scroll-tick-elapsed/edge': 'same | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'same | - | -',
		'window-resized': 'same | - | -',
		autofilled: 'closed v=banana anchor=b [a b c d] wanted | - | propose cherry none',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | -',
	},
	open: {
		'items-changed': 'open v=banana anchor=b [a b c d e] wanted mouse held align=item | - | -',
		'items-changed/orphaned': 'open v=banana anchor=- [a c] wanted mouse held align=item | - | propose null none',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted mouse held align=item | - | -',
		'value-changed/cleared': 'open v=null anchor=b [a b c d] wanted mouse held align=item | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/touch': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted mouse | - | cancel selection-guard',
		'popup-closed/focus-out': 'closing v=banana anchor=b [a b c d] wanted mouse | - | cancel selection-guard, touched',
		'popup-hidden': 'same | - | -',
		'selection-guard-elapsed':
			'open v=banana anchor=b [a b c d] wanted mouse held align=item selected-ok unselected-ok | - | -',
		'press-released': 'open v=banana anchor=b [a b c d] wanted mouse released align=item | - | close cancel-open',
		'press-released/popup': 'open v=banana anchor=b [a b c d] wanted mouse released align=item | - | -',
		'trigger-focused': 'same | - | close none',
		'focus-left': 'same | - | -',
		typed: 'open v=banana anchor=b [a b c d] wanted typing="c" mouse held align=item | handled | highlight c keyboard',
		'typed/space': 'same | - | -',
		'typed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" mouse held align=item | handled | highlight c keyboard',
		'typed/disabled': 'same | - | -',
		'item-pointer-down': 'open v=banana anchor=b [a b c d] wanted mouse held align=item pressed=a | - | -',
		'item-dragged': 'open v=banana anchor=b [a b c d] wanted mouse held align=item unselected-ok drag=8 | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose apple item-press, close item-press',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | handled | propose apple item-press, close item-press',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled': 'open v=banana anchor=b [a b c d] wanted mouse up down held align=item | - | -',
		'arrow-hovered':
			'open v=banana anchor=b [a b c d] wanted mouse held align=item scrolling=down | - | highlight none none, start scroll-tick 40',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left': 'same | - | -',
		'scroll-tick-elapsed': 'same | - | -',
		'scroll-tick-elapsed/edge': 'same | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'open v=banana anchor=b [a b c d] wanted mouse held align=trigger | - | -',
		'window-resized': 'same | - | close window-resize',
		autofilled: 'same | - | propose cherry none',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/ready': {
		'items-changed':
			'open v=banana anchor=b [a b c d e] wanted mouse released align=item selected-ok unselected-ok | - | -',
		'items-changed/orphaned':
			'open v=banana anchor=- [a c] wanted mouse released align=item selected-ok unselected-ok | - | propose null none',
		'value-changed':
			'open v=cherry anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok | - | -',
		'value-changed/cleared':
			'open v=null anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/touch': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted mouse | - | cancel selection-guard',
		'popup-closed/focus-out': 'closing v=banana anchor=b [a b c d] wanted mouse | - | cancel selection-guard, touched',
		'popup-hidden': 'same | - | -',
		'selection-guard-elapsed': 'same | - | -',
		'press-released': 'same | - | -',
		'press-released/popup': 'same | - | -',
		'trigger-focused': 'same | - | close none',
		'focus-left': 'same | - | -',
		typed:
			'open v=banana anchor=b [a b c d] wanted typing="c" mouse released align=item selected-ok unselected-ok | handled | highlight c keyboard',
		'typed/space': 'same | - | -',
		'typed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" mouse released align=item selected-ok unselected-ok | handled | highlight c keyboard',
		'typed/disabled': 'same | - | -',
		'item-pointer-down':
			'open v=banana anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok pressed=a | - | -',
		'item-dragged':
			'open v=banana anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok drag=8 | - | -',
		'item-released': 'same | handled | focus a, propose apple item-press, close item-press',
		'item-released/selected': 'same | handled | focus b, propose banana item-press, close item-press',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose apple item-press, close item-press',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | handled | propose apple item-press, close item-press',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled':
			'open v=banana anchor=b [a b c d] wanted mouse up down released align=item selected-ok unselected-ok | - | -',
		'arrow-hovered':
			'open v=banana anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok scrolling=down | - | highlight none none, start scroll-tick 40',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left': 'same | - | -',
		'scroll-tick-elapsed': 'same | - | -',
		'scroll-tick-elapsed/edge': 'same | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=banana anchor=b [a b c d] wanted mouse released align=trigger selected-ok unselected-ok | - | -',
		'window-resized': 'same | - | close window-resize',
		autofilled: 'same | - | propose cherry none',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	'open/scrolling': {
		'items-changed':
			'open v=banana anchor=b [a b c d e] wanted mouse released align=item selected-ok unselected-ok scrolling=down | - | -',
		'items-changed/orphaned':
			'open v=banana anchor=- [a c] wanted mouse released align=item selected-ok unselected-ok scrolling=down | - | propose null none',
		'value-changed':
			'open v=cherry anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok scrolling=down | - | -',
		'value-changed/cleared':
			'open v=null anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok scrolling=down | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/touch': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'closing v=banana anchor=b [a b c d] wanted mouse | - | cancel selection-guard, cancel scroll-tick',
		'popup-closed/focus-out':
			'closing v=banana anchor=b [a b c d] wanted mouse | - | cancel selection-guard, cancel scroll-tick, touched',
		'popup-hidden': 'same | - | -',
		'selection-guard-elapsed': 'same | - | -',
		'press-released': 'same | - | -',
		'press-released/popup': 'same | - | -',
		'trigger-focused': 'same | - | close none',
		'focus-left': 'same | - | -',
		typed:
			'open v=banana anchor=b [a b c d] wanted typing="c" mouse released align=item selected-ok unselected-ok scrolling=down | handled | highlight c keyboard',
		'typed/space': 'same | - | -',
		'typed/read-only':
			'open v=banana anchor=b [a b c d] wanted typing="c" mouse released align=item selected-ok unselected-ok scrolling=down | handled | highlight c keyboard',
		'typed/disabled': 'same | - | -',
		'item-pointer-down':
			'open v=banana anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok pressed=a scrolling=down | - | -',
		'item-dragged':
			'open v=banana anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok drag=8 scrolling=down | - | -',
		'item-released': 'same | handled | focus a, propose apple item-press, close item-press',
		'item-released/selected': 'same | handled | focus b, propose banana item-press, close item-press',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose apple item-press, close item-press',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | handled | propose apple item-press, close item-press',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled':
			'open v=banana anchor=b [a b c d] wanted mouse up down released align=item selected-ok unselected-ok scrolling=down | - | -',
		'arrow-hovered': 'same | - | -',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left':
			'open v=banana anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok | - | cancel scroll-tick',
		'scroll-tick-elapsed':
			'open v=banana anchor=b [a b c d] wanted mouse up down released align=item selected-ok unselected-ok scrolling=down | - | highlight none none, scroll 40, start scroll-tick 40',
		'scroll-tick-elapsed/edge':
			'open v=banana anchor=b [a b c d] wanted mouse up released align=item selected-ok unselected-ok | - | highlight none none, scroll 60',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=banana anchor=b [a b c d] wanted mouse released align=trigger selected-ok unselected-ok scrolling=down | - | -',
		'window-resized': 'same | - | close window-resize',
		autofilled: 'same | - | propose cherry none',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard, cancel scroll-tick',
	},
	'open/multiple': {
		'items-changed':
			'open v=[banana] anchor=b [a b c d e] wanted mouse held align=item selected-ok unselected-ok | - | -',
		'items-changed/orphaned':
			'open v=[banana] anchor=- [a c] wanted mouse held align=item selected-ok unselected-ok | - | propose [] none',
		'value-changed': 'open v=cherry anchor=b [a b c d] wanted mouse held align=item selected-ok unselected-ok | - | -',
		'value-changed/cleared':
			'open v=null anchor=b [a b c d] wanted mouse held align=item selected-ok unselected-ok | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/touch': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'closing v=[banana] anchor=b [a b c d] wanted mouse | - | cancel selection-guard',
		'popup-closed/focus-out':
			'closing v=[banana] anchor=b [a b c d] wanted mouse | - | cancel selection-guard, touched',
		'popup-hidden': 'same | - | -',
		'selection-guard-elapsed': 'same | - | -',
		'press-released':
			'open v=[banana] anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok | - | close cancel-open',
		'press-released/popup':
			'open v=[banana] anchor=b [a b c d] wanted mouse released align=item selected-ok unselected-ok | - | -',
		'trigger-focused': 'same | - | close none',
		'focus-left': 'same | - | -',
		typed:
			'open v=[banana] anchor=b [a b c d] wanted typing="c" mouse held align=item selected-ok unselected-ok | handled | highlight c keyboard',
		'typed/space': 'same | - | -',
		'typed/read-only':
			'open v=[banana] anchor=b [a b c d] wanted typing="c" mouse held align=item selected-ok unselected-ok | handled | highlight c keyboard',
		'typed/disabled': 'same | - | -',
		'item-pointer-down':
			'open v=[banana] anchor=b [a b c d] wanted mouse held align=item selected-ok unselected-ok pressed=a | - | -',
		'item-dragged':
			'open v=[banana] anchor=b [a b c d] wanted mouse held align=item selected-ok unselected-ok drag=8 | - | -',
		'item-released': 'same | handled | focus a, propose [banana apple] item-press toggled=a',
		'item-released/selected': 'same | handled | focus b, propose [] item-press toggled=b',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | handled | propose [banana apple] item-press toggled=a',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | handled | propose [banana apple] item-press toggled=a',
		'item-clicked/read-only': 'same | handled | -',
		'list-scrolled':
			'open v=[banana] anchor=b [a b c d] wanted mouse up down held align=item selected-ok unselected-ok | - | -',
		'arrow-hovered':
			'open v=[banana] anchor=b [a b c d] wanted mouse held align=item selected-ok unselected-ok scrolling=down | - | highlight none none, start scroll-tick 40',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left': 'same | - | -',
		'scroll-tick-elapsed': 'same | - | -',
		'scroll-tick-elapsed/edge': 'same | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused':
			'open v=[banana] anchor=b [a b c d] wanted mouse held align=trigger selected-ok unselected-ok | - | -',
		'window-resized': 'same | - | close window-resize',
		autofilled: 'same | - | -',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | cancel selection-guard',
	},
	closing: {
		'items-changed': 'closing v=banana anchor=b [a b c d e] wanted mouse | - | -',
		'items-changed/orphaned': 'closing v=banana anchor=- [a c] wanted mouse | - | propose null none',
		'value-changed': 'closing v=cherry anchor=c [a b c d] wanted mouse | - | -',
		'value-changed/cleared': 'closing v=null anchor=- [a b c d] wanted mouse | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'open v=banana anchor=b [a b c d] wanted mouse held align=item | - | start selection-guard 400',
		'popup-opened/touch':
			'open v=banana anchor=b [a b c d] wanted touch released align=trigger | - | start selection-guard 400',
		'popup-opened/keyboard':
			'open v=banana anchor=b [a b c d] wanted keyboard released align=item | - | start selection-guard 400',
		'popup-closed': 'same | - | -',
		'popup-closed/focus-out': 'same | - | -',
		'popup-hidden': 'closed v=banana anchor=b [a b c d] wanted | - | -',
		'selection-guard-elapsed': 'same | - | -',
		'press-released': 'same | - | -',
		'press-released/popup': 'same | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		typed: 'closing v=banana anchor=b [a b c d] wanted typing="c" mouse | - | propose cherry none',
		'typed/space': 'same | - | -',
		'typed/read-only': 'same | - | -',
		'typed/disabled': 'same | - | -',
		'item-pointer-down': 'same | - | -',
		'item-dragged': 'same | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | - | -',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | - | -',
		'item-clicked/read-only': 'same | - | -',
		'list-scrolled': 'same | - | -',
		'arrow-hovered': 'same | - | -',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left': 'same | - | -',
		'scroll-tick-elapsed': 'same | - | -',
		'scroll-tick-elapsed/edge': 'same | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'same | - | -',
		'window-resized': 'same | - | -',
		autofilled: 'same | - | propose cherry none',
		'hidden-input-focused': 'same | handled | focus trigger',
		destroyed: 'destroyed | - | -',
	},
	destroyed: {
		'items-changed': 'same | - | -',
		'items-changed/orphaned': 'same | - | -',
		'value-changed': 'same | - | -',
		'value-changed/cleared': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/touch': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'same | - | -',
		'popup-closed/focus-out': 'same | - | -',
		'popup-hidden': 'same | - | -',
		'selection-guard-elapsed': 'same | - | -',
		'press-released': 'same | - | -',
		'press-released/popup': 'same | - | -',
		'trigger-focused': 'same | - | -',
		'focus-left': 'same | - | -',
		typed: 'same | - | -',
		'typed/space': 'same | - | -',
		'typed/read-only': 'same | - | -',
		'typed/disabled': 'same | - | -',
		'item-pointer-down': 'same | - | -',
		'item-dragged': 'same | - | -',
		'item-released': 'same | - | -',
		'item-released/selected': 'same | - | -',
		'item-released/touch': 'same | - | -',
		'item-clicked': 'same | - | -',
		'item-clicked/touch': 'same | - | -',
		'item-clicked/disabled-item': 'same | - | -',
		'item-clicked/key': 'same | - | -',
		'item-clicked/read-only': 'same | - | -',
		'list-scrolled': 'same | - | -',
		'arrow-hovered': 'same | - | -',
		'arrow-hovered/still': 'same | - | -',
		'arrow-left': 'same | - | -',
		'scroll-tick-elapsed': 'same | - | -',
		'scroll-tick-elapsed/edge': 'same | - | -',
		'popup-aligned': 'same | - | -',
		'alignment-refused': 'same | - | -',
		'window-resized': 'same | - | -',
		autofilled: 'same | - | -',
		'hidden-input-focused': 'same | - | -',
		destroyed: 'same | - | -',
	},
};

function declared(modelSource: string, typeName: string, discriminant: 'kind' | 'type'): string[] {
	const start = modelSource.indexOf(`export type ${typeName}`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('select transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('select-next/src/lib/model/brn-select-model.ts');
			stateKinds = declared(source, 'BrnSelectState', 'kind');
			eventTypes = declared(source, 'BrnSelectEvent', 'type');
			expect(stateKinds.length).toBeGreaterThan(0);
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, for an unguarded popup, for auto-scrolling and for multiple selection', () => {
			expect(Object.keys(table).sort()).toEqual(
				[...stateKinds, 'open/ready', 'open/scrolling', 'open/multiple'].sort(),
			);
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
