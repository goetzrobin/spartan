import {
	type BrnInlineEvent,
	type BrnInlinePopup,
	type BrnInlineRect,
	type BrnInlineState,
	brnInlineAimFor,
	brnInlineLineAt,
	brnInlineLines,
	brnInlinePopup,
	brnInlineReference,
	nextBrnInline,
} from './brn-popover-inline';
import { toBrnTriggerId } from './brn-popover-model';

const a = toBrnTriggerId('a');
const b = toBrnTriggerId('b');
const aim = { x: 10, y: 30, line: 1 };
const off: BrnInlineState = { kind: 'off' };
const unaimed: BrnInlineState = { kind: 'unaimed' };
const aimed: BrnInlineState = { kind: 'aimed', trigger: a, aim, taken: 'closed' };
const aimedClosing: BrnInlineState = { kind: 'aimed', trigger: a, aim, taken: 'closing' };
const elsewhere = { x: 50, y: 5, line: 0 };
const on = (popup: BrnInlinePopup, at = aim, trigger = a): BrnInlineEvent => ({
	type: 'pointer-on-trigger',
	trigger,
	aim: at,
	popup,
});

const table: readonly [string, BrnInlineState, BrnInlineEvent, BrnInlineState][] = [
	['off, enabled is unaimed', off, { type: 'enabled' }, unaimed],
	['off, pointer on a trigger of a closed popup stays off', off, on('closed'), off],
	['off, pointer on a trigger of a closing popup stays off', off, on('closing'), off],
	['off, pointer on a trigger of an open popup stays off', off, on('open'), off],
	['off, trigger-focused stays off', off, { type: 'trigger-focused' }, off],
	['off, closing stays off', off, { type: 'closing' }, off],
	['off, closed stays off', off, { type: 'closed' }, off],
	['unaimed, enabled changes nothing', unaimed, { type: 'enabled' }, unaimed],
	['unaimed, pointer on a trigger of a closed popup aims at its line', unaimed, on('closed'), aimed],
	['unaimed, pointer on a trigger of a closing popup aims for the reopen', unaimed, on('closing'), aimedClosing],
	['unaimed, pointer on a trigger of an open popup changes nothing', unaimed, on('open'), unaimed],
	['unaimed, trigger-focused stays unaimed', unaimed, { type: 'trigger-focused' }, unaimed],
	['unaimed, closing stays unaimed', unaimed, { type: 'closing' }, unaimed],
	['unaimed, closed stays unaimed', unaimed, { type: 'closed' }, unaimed],
	['aimed, enabled changes nothing', aimed, { type: 'enabled' }, aimed],
	[
		'aimed, pointer on a trigger of a closed popup takes the latest line',
		aimed,
		on('closed', elsewhere, b),
		{ kind: 'aimed', trigger: b, aim: elsewhere, taken: 'closed' },
	],
	[
		'aimed, pointer on a trigger of a closing popup takes the latest line',
		aimed,
		on('closing', elsewhere),
		{ kind: 'aimed', trigger: a, aim: elsewhere, taken: 'closing' },
	],
	['aimed, pointer on a trigger of an open popup keeps the opened line', aimed, on('open', elsewhere), aimed],
	['aimed, trigger-focused forgets the line', aimed, { type: 'trigger-focused' }, unaimed],
	['aimed, closing forgets the line', aimed, { type: 'closing' }, unaimed],
	['aimed, closed forgets a line taken before the close', aimed, { type: 'closed' }, unaimed],
	['aimed, closed keeps a line taken during the close, for the reopen', aimedClosing, { type: 'closed' }, aimed],
];

const rect = (left: number, top: number, right: number, bottom: number): BrnInlineRect => ({
	left,
	top,
	right,
	bottom,
});
const threeLines = [rect(40, 0, 140, 20), rect(0, 20, 140, 40), rect(0, 40, 60, 60)];

describe('nextBrnInline', () => {
	it.each(table)('%s', (_name, state, event, expected) => {
		expect(nextBrnInline(state, event)).toEqual({ state: expected, commands: [], result: null });
	});

	it('has a row for every state and event', () => {
		const name = (event: BrnInlineEvent) =>
			event.type === 'pointer-on-trigger' ? `${event.type}-${event.popup}` : event.type;
		const pairs = new Set(table.map(([, state, event]) => `${state.kind}×${name(event)}`));
		const events = [
			'enabled',
			'pointer-on-trigger-closed',
			'pointer-on-trigger-closing',
			'pointer-on-trigger-open',
			'trigger-focused',
			'closing',
			'closed',
		];
		expect([...pairs].sort()).toEqual(
			['off', 'unaimed', 'aimed'].flatMap((kind) => events.map((event) => `${kind}×${event}`)).sort(),
		);
	});

	it('reads the popup phase from the popover state', () => {
		expect(
			[{ kind: 'destroyed' } as const, { kind: 'closing' } as never, { kind: 'open' } as never].map(brnInlinePopup),
		).toEqual(['closed', 'closing', 'open']);
	});

	it('gives the aim only to the trigger it was taken on', () => {
		expect([brnInlineAimFor(aimed, a), brnInlineAimFor(aimed, b), brnInlineAimFor(unaimed, a)]).toEqual([
			aim,
			null,
			null,
		]);
	});
});

describe('brnInlineReference', () => {
	it('merges the rects of one line and splits lines by half a line height', () => {
		expect(brnInlineLines([rect(0, 20, 30, 40), rect(30, 21, 60, 40), rect(0, 0, 50, 20)])).toEqual([
			rect(0, 0, 50, 20),
			rect(0, 20, 60, 40),
		]);
	});

	it('finds the line under a point, with 2px of slack', () => {
		const lines = brnInlineLines(threeLines);
		expect([brnInlineLineAt(lines, 70, 30), brnInlineLineAt(lines, 61, 50), brnInlineLineAt(lines, 100, 50)]).toEqual([
			1,
			2,
			null,
		]);
	});

	it('has no reference for a trigger on one line', () => {
		expect(brnInlineReference([rect(0, 0, 50, 20)], 'bottom', null)).toBeNull();
	});

	it('uses the hovered line', () => {
		expect(brnInlineReference(threeLines, 'bottom', { x: 70, y: 30, line: 1 })).toEqual(rect(0, 20, 140, 40));
	});

	it('falls back to the line under the point when no line was recorded', () => {
		expect(brnInlineReference(threeLines, 'bottom', { x: 70, y: 10, line: null })).toEqual(rect(40, 0, 140, 20));
	});

	it.each([
		['bottom', rect(0, 0, 60, 60)],
		['top', rect(40, 0, 140, 60)],
		['right', rect(0, 0, 140, 40)],
		['left', rect(0, 20, 140, 60)],
	] as const)('without an aim uses the rect aligned to the %s side', (side, expected) => {
		expect(brnInlineReference(threeLines, side, null)).toEqual(expected);
	});

	it('uses the bounds of two disjoint lines when the point is on neither', () => {
		const disjoint = [rect(100, 0, 140, 20), rect(0, 20, 40, 40)];
		expect(brnInlineReference(disjoint, 'bottom', { x: 70, y: 20, line: null })).toEqual(rect(0, 0, 140, 40));
	});
});
