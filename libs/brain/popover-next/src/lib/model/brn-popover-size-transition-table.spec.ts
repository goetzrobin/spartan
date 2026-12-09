import { brnPx } from '@spartan-ng/brain/core';
import { commands } from 'vitest/browser';
import { toBrnTriggerId } from './brn-popover-model';
import {
	type BrnPopoverSizeBox,
	type BrnPopoverSizeCommand,
	type BrnPopoverSizeContext,
	type BrnPopoverSizeEvent,
	type BrnPopoverSizeState,
	type BrnPopoverSizeStep,
	type BrnPopoverSizing,
	brnPopoverSizeEventOf,
	brnPopoverSizeIsEmpty,
	brnPopoverSizeWaitEnded,
	initialBrnPopoverSizeState,
} from './brn-popover-size';
import { brnPopoverPopupAnchoring } from './brn-popover-size-derived';
import { nextBrnPopoverSizeState } from './brn-popover-size-steps';

const box = (width: number, height: number): BrnPopoverSizeBox => ({ width: brnPx(width), height: brnPx(height) });

const OLD = box(120, 40);
const NEW = box(200, 90);
const SHOWN = box(150, 60);
const EMPTY = box(0, 0);
const RUN = 3;
const STALE = 2;

const AUTO_RESIZE: BrnPopoverSizeContext = { morphFrom: 'committed', emptyMeasure: 'commit', whileClosing: 'follow' };
const FIXED_SIZE: BrnPopoverSizeContext = { morphFrom: 'rendered', emptyMeasure: 'keep', whileClosing: 'hold' };

type Kind = BrnPopoverSizing['kind'];

const rows: Record<Kind, BrnPopoverSizing> = {
	unsized: { kind: 'unsized' },
	resting: { kind: 'resting' },
	unmeasured: { kind: 'unmeasured', run: RUN },
	auto: { kind: 'auto', size: OLD },
	remeasuring: { kind: 'remeasuring', from: OLD, run: RUN },
	morphing: { kind: 'morphing', from: OLD, to: NEW, run: RUN },
	pinned: { kind: 'pinned', size: NEW, run: RUN },
	held: { kind: 'held', size: OLD },
};

interface Column {
	readonly event: BrnPopoverSizeEvent;
	readonly context: BrnPopoverSizeContext;
}

const measured = (run: number, rendered: BrnPopoverSizeBox, natural: BrnPopoverSizeBox): BrnPopoverSizeEvent => ({
	type: 'content-measured',
	run,
	rendered,
	natural,
});

const columns = {
	'viewport registered, open': { event: { type: 'viewport-registered', open: true }, context: AUTO_RESIZE },
	'viewport registered, closed': { event: { type: 'viewport-registered', open: false }, context: AUTO_RESIZE },
	'viewport removed': { event: { type: 'viewport-removed' }, context: AUTO_RESIZE },
	'popup opened': { event: { type: 'popup-opened' }, context: AUTO_RESIZE },
	'content swapped': { event: { type: 'content-swapped' }, context: AUTO_RESIZE },
	'popup closing': { event: { type: 'popup-closing' }, context: AUTO_RESIZE },
	'popup closing, held': { event: { type: 'popup-closing' }, context: FIXED_SIZE },
	'popup closed': { event: { type: 'popup-closed' }, context: AUTO_RESIZE },
	'content measured': { event: measured(RUN, SHOWN, NEW), context: AUTO_RESIZE },
	'content measured, from the rendered size': { event: measured(RUN, SHOWN, NEW), context: FIXED_SIZE },
	'content measured, nothing rendered': { event: measured(RUN, EMPTY, NEW), context: FIXED_SIZE },
	'content measured empty': { event: measured(RUN, SHOWN, EMPTY), context: AUTO_RESIZE },
	'content measured empty, kept': { event: measured(RUN, SHOWN, EMPTY), context: FIXED_SIZE },
	'content measured for a stale run': { event: measured(STALE, SHOWN, NEW), context: AUTO_RESIZE },
	'measure skipped': { event: { type: 'measure-skipped', run: RUN }, context: AUTO_RESIZE },
	'measure skipped for a stale run': { event: { type: 'measure-skipped', run: STALE }, context: AUTO_RESIZE },
	'frame refused': { event: { type: 'frame-refused', run: RUN }, context: AUTO_RESIZE },
	'frame refused for a stale run': { event: { type: 'frame-refused', run: STALE }, context: AUTO_RESIZE },
	'frame painted': { event: { type: 'frame-painted', run: RUN }, context: AUTO_RESIZE },
	'frame painted for a stale run': { event: { type: 'frame-painted', run: STALE }, context: AUTO_RESIZE },
	'animations finished': { event: { type: 'animations-finished', run: RUN }, context: AUTO_RESIZE },
	'animations finished for a stale run': { event: { type: 'animations-finished', run: STALE }, context: AUTO_RESIZE },
	'animations interrupted': { event: { type: 'animations-interrupted', run: RUN }, context: AUTO_RESIZE },
	'animations interrupted for a stale run': {
		event: { type: 'animations-interrupted', run: STALE },
		context: AUTO_RESIZE,
	},
} satisfies Record<string, Column>;

type ColumnName = keyof typeof columns;

const size = ({ width, height }: BrnPopoverSizeBox) => `${width}x${height}`;

function describeSizing(sizing: BrnPopoverSizing): string {
	switch (sizing.kind) {
		case 'unsized':
		case 'resting': {
			return sizing.kind;
		}
		case 'unmeasured': {
			return `unmeasured#${sizing.run}`;
		}
		case 'auto':
		case 'held': {
			return `${sizing.kind}(${size(sizing.size)})`;
		}
		case 'remeasuring': {
			return `remeasuring#${sizing.run}(from ${size(sizing.from)})`;
		}
		case 'morphing': {
			return `morphing#${sizing.run}(${size(sizing.from)} -> ${size(sizing.to)})`;
		}
		case 'pinned': {
			return `pinned#${sizing.run}(${size(sizing.size)})`;
		}
	}
}

function describeValue(value: Extract<BrnPopoverSizeCommand, { type: 'write-size-variables' }>['popup']): string {
	switch (value.kind) {
		case 'unset':
		case 'auto': {
			return value.kind;
		}
		case 'fixed': {
			return size(value.size);
		}
	}
}

function describeCommand(command: BrnPopoverSizeCommand): string {
	switch (command.type) {
		case 'measure':
		case 'await-frame':
		case 'await-animations': {
			return `${command.type}#${command.run}`;
		}
		case 'write-size-variables': {
			return `write(popup ${describeValue(command.popup)}, positioner ${describeValue(command.positioner)})`;
		}
	}
}

function describeStep(step: BrnPopoverSizeStep): string {
	return [describeSizing(step.state.sizing), `runs ${step.state.runs}`, ...step.commands.map(describeCommand)].join(
		' | ',
	);
}

const SAME: Record<Kind, string> = {
	unsized: 'unsized | runs 3',
	resting: 'resting | runs 3',
	unmeasured: 'unmeasured#3 | runs 3',
	auto: 'auto(120x40) | runs 3',
	remeasuring: 'remeasuring#3(from 120x40) | runs 3',
	morphing: 'morphing#3(120x40 -> 200x90) | runs 3',
	pinned: 'pinned#3(200x90) | runs 3',
	held: 'held(120x40) | runs 3',
};

const FIRST = 'unmeasured#4 | runs 4 | measure#4';
const UNSET = 'unsized | runs 3 | write(popup unset, positioner unset)';
const RESTING = 'resting | runs 3';

const table: Record<Kind, Record<ColumnName, string>> = {
	unsized: {
		'viewport registered, open': FIRST,
		'viewport registered, closed': RESTING,
		'viewport removed': SAME.unsized,
		'popup opened': SAME.unsized,
		'content swapped': SAME.unsized,
		'popup closing': SAME.unsized,
		'popup closing, held': SAME.unsized,
		'popup closed': SAME.unsized,
		'content measured': SAME.unsized,
		'content measured, from the rendered size': SAME.unsized,
		'content measured, nothing rendered': SAME.unsized,
		'content measured empty': SAME.unsized,
		'content measured empty, kept': SAME.unsized,
		'content measured for a stale run': SAME.unsized,
		'measure skipped': SAME.unsized,
		'measure skipped for a stale run': SAME.unsized,
		'frame refused': SAME.unsized,
		'frame refused for a stale run': SAME.unsized,
		'frame painted': SAME.unsized,
		'frame painted for a stale run': SAME.unsized,
		'animations finished': SAME.unsized,
		'animations finished for a stale run': SAME.unsized,
		'animations interrupted': SAME.unsized,
		'animations interrupted for a stale run': SAME.unsized,
	},
	resting: {
		'viewport registered, open': FIRST,
		'viewport registered, closed': SAME.resting,
		'viewport removed': UNSET,
		'popup opened': FIRST,
		'content swapped': SAME.resting,
		'popup closing': SAME.resting,
		'popup closing, held': SAME.resting,
		'popup closed': SAME.resting,
		'content measured': SAME.resting,
		'content measured, from the rendered size': SAME.resting,
		'content measured, nothing rendered': SAME.resting,
		'content measured empty': SAME.resting,
		'content measured empty, kept': SAME.resting,
		'content measured for a stale run': SAME.resting,
		'measure skipped': SAME.resting,
		'measure skipped for a stale run': SAME.resting,
		'frame refused': SAME.resting,
		'frame refused for a stale run': SAME.resting,
		'frame painted': SAME.resting,
		'frame painted for a stale run': SAME.resting,
		'animations finished': SAME.resting,
		'animations finished for a stale run': SAME.resting,
		'animations interrupted': SAME.resting,
		'animations interrupted for a stale run': SAME.resting,
	},
	unmeasured: {
		'viewport registered, open': SAME.unmeasured,
		'viewport registered, closed': SAME.unmeasured,
		'viewport removed': UNSET,
		'popup opened': SAME.unmeasured,
		'content swapped': FIRST,
		'popup closing': SAME.unmeasured,
		'popup closing, held': SAME.unmeasured,
		'popup closed': RESTING,
		'content measured': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured, from the rendered size': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured, nothing rendered': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured empty': 'auto(0x0) | runs 3 | write(popup auto, positioner 0x0)',
		'content measured empty, kept': SAME.unmeasured,
		'content measured for a stale run': SAME.unmeasured,
		'measure skipped': RESTING,
		'measure skipped for a stale run': SAME.unmeasured,
		'frame refused': SAME.unmeasured,
		'frame refused for a stale run': SAME.unmeasured,
		'frame painted': SAME.unmeasured,
		'frame painted for a stale run': SAME.unmeasured,
		'animations finished': SAME.unmeasured,
		'animations finished for a stale run': SAME.unmeasured,
		'animations interrupted': SAME.unmeasured,
		'animations interrupted for a stale run': SAME.unmeasured,
	},
	auto: {
		'viewport registered, open': SAME.auto,
		'viewport registered, closed': SAME.auto,
		'viewport removed': UNSET,
		'popup opened': 'remeasuring#4(from 120x40) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40) | runs 4 | measure#4',
		'popup closing': SAME.auto,
		'popup closing, held': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		'popup closed': RESTING,
		'content measured': SAME.auto,
		'content measured, from the rendered size': SAME.auto,
		'content measured, nothing rendered': SAME.auto,
		'content measured empty': SAME.auto,
		'content measured empty, kept': SAME.auto,
		'content measured for a stale run': SAME.auto,
		'measure skipped': SAME.auto,
		'measure skipped for a stale run': SAME.auto,
		'frame refused': SAME.auto,
		'frame refused for a stale run': SAME.auto,
		'frame painted': SAME.auto,
		'frame painted for a stale run': SAME.auto,
		'animations finished': SAME.auto,
		'animations finished for a stale run': SAME.auto,
		'animations interrupted': SAME.auto,
		'animations interrupted for a stale run': SAME.auto,
	},
	remeasuring: {
		'viewport registered, open': SAME.remeasuring,
		'viewport registered, closed': SAME.remeasuring,
		'viewport removed': UNSET,
		'popup opened': 'remeasuring#4(from 120x40) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40) | runs 4 | measure#4',
		'popup closing': SAME.remeasuring,
		'popup closing, held': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		'popup closed': RESTING,
		'content measured':
			'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
		'content measured, from the rendered size':
			'morphing#3(150x60 -> 200x90) | runs 3 | write(popup 150x60, positioner 200x90) | await-frame#3',
		'content measured, nothing rendered':
			'morphing#3(200x90 -> 200x90) | runs 3 | write(popup 200x90, positioner 200x90) | await-frame#3',
		'content measured empty':
			'morphing#3(120x40 -> 0x0) | runs 3 | write(popup 120x40, positioner 0x0) | await-frame#3',
		'content measured empty, kept':
			'morphing#3(150x60 -> 120x40) | runs 3 | write(popup 150x60, positioner 120x40) | await-frame#3',
		'content measured for a stale run': SAME.remeasuring,
		'measure skipped': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'measure skipped for a stale run': SAME.remeasuring,
		'frame refused': SAME.remeasuring,
		'frame refused for a stale run': SAME.remeasuring,
		'frame painted': SAME.remeasuring,
		'frame painted for a stale run': SAME.remeasuring,
		'animations finished': SAME.remeasuring,
		'animations finished for a stale run': SAME.remeasuring,
		'animations interrupted': SAME.remeasuring,
		'animations interrupted for a stale run': SAME.remeasuring,
	},
	morphing: {
		'viewport registered, open': SAME.morphing,
		'viewport registered, closed': SAME.morphing,
		'viewport removed': UNSET,
		'popup opened': 'remeasuring#4(from 200x90) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 200x90) | runs 4 | measure#4',
		'popup closing': SAME.morphing,
		'popup closing, held': 'held(200x90) | runs 3 | write(popup 200x90, positioner 200x90)',
		'popup closed': RESTING,
		'content measured': SAME.morphing,
		'content measured, from the rendered size': SAME.morphing,
		'content measured, nothing rendered': SAME.morphing,
		'content measured empty': SAME.morphing,
		'content measured empty, kept': SAME.morphing,
		'content measured for a stale run': SAME.morphing,
		'measure skipped': SAME.morphing,
		'measure skipped for a stale run': SAME.morphing,
		'frame refused': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'frame refused for a stale run': SAME.morphing,
		'frame painted': 'pinned#3(200x90) | runs 3 | write(popup 200x90, positioner 200x90) | await-frame#3',
		'frame painted for a stale run': SAME.morphing,
		'animations finished': SAME.morphing,
		'animations finished for a stale run': SAME.morphing,
		'animations interrupted': SAME.morphing,
		'animations interrupted for a stale run': SAME.morphing,
	},
	pinned: {
		'viewport registered, open': SAME.pinned,
		'viewport registered, closed': SAME.pinned,
		'viewport removed': UNSET,
		'popup opened': 'remeasuring#4(from 200x90) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 200x90) | runs 4 | measure#4',
		'popup closing': SAME.pinned,
		'popup closing, held': 'held(200x90) | runs 3 | write(popup 200x90, positioner 200x90)',
		'popup closed': RESTING,
		'content measured': SAME.pinned,
		'content measured, from the rendered size': SAME.pinned,
		'content measured, nothing rendered': SAME.pinned,
		'content measured empty': SAME.pinned,
		'content measured empty, kept': SAME.pinned,
		'content measured for a stale run': SAME.pinned,
		'measure skipped': SAME.pinned,
		'measure skipped for a stale run': SAME.pinned,
		'frame refused': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'frame refused for a stale run': SAME.pinned,
		'frame painted': 'pinned#3(200x90) | runs 3 | await-animations#3',
		'frame painted for a stale run': SAME.pinned,
		'animations finished': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'animations finished for a stale run': SAME.pinned,
		'animations interrupted': 'pinned#3(200x90) | runs 3 | await-animations#3',
		'animations interrupted for a stale run': SAME.pinned,
	},
	held: {
		'viewport registered, open': SAME.held,
		'viewport registered, closed': SAME.held,
		'viewport removed': UNSET,
		'popup opened': 'remeasuring#4(from 120x40) | runs 4 | measure#4',
		'content swapped': SAME.held,
		'popup closing': SAME.held,
		'popup closing, held': SAME.held,
		'popup closed': RESTING,
		'content measured': SAME.held,
		'content measured, from the rendered size': SAME.held,
		'content measured, nothing rendered': SAME.held,
		'content measured empty': SAME.held,
		'content measured empty, kept': SAME.held,
		'content measured for a stale run': SAME.held,
		'measure skipped': SAME.held,
		'measure skipped for a stale run': SAME.held,
		'frame refused': SAME.held,
		'frame refused for a stale run': SAME.held,
		'frame painted': SAME.held,
		'frame painted for a stale run': SAME.held,
		'animations finished': SAME.held,
		'animations finished for a stale run': SAME.held,
		'animations interrupted': SAME.held,
		'animations interrupted for a stale run': SAME.held,
	},
};

const stateOf = (kind: Kind): BrnPopoverSizeState => ({ sizing: rows[kind], runs: RUN });

describe('brnPopoverSize model', () => {
	describe.each(Object.keys(rows) as Kind[])('from %s', (kind) => {
		it('decides every column, and no other', () => {
			expect(Object.keys(table[kind]).sort()).toEqual(Object.keys(columns).sort());
		});

		it.each(Object.keys(columns) as ColumnName[])('%s gives the listed state and commands', (name) => {
			const column: Column = columns[name];
			expect(describeStep(nextBrnPopoverSizeState(stateOf(kind), column.event, column.context))).toEqual(
				table[kind][name],
			);
		});
	});

	it('starts unsized, with no run', () => {
		expect(describeStep({ state: initialBrnPopoverSizeState(), commands: [] })).toBe('unsized | runs 0');
	});

	it('goes from the old size to the new one and releases it: old, then new a frame later, then auto [ng-27]', () => {
		const events: readonly BrnPopoverSizeEvent[] = [
			{ type: 'viewport-registered', open: true },
			measured(1, EMPTY, OLD),
			{ type: 'content-swapped' },
			measured(2, OLD, NEW),
			{ type: 'frame-painted', run: 2 },
			{ type: 'frame-painted', run: 2 },
			{ type: 'animations-finished', run: 2 },
		];
		const steps: string[] = [];
		let state = initialBrnPopoverSizeState();
		for (const event of events) {
			const step = nextBrnPopoverSizeState(state, event, AUTO_RESIZE);
			steps.push(describeStep(step));
			state = step.state;
		}
		expect(steps).toEqual([
			'unmeasured#1 | runs 1 | measure#1',
			'auto(120x40) | runs 1 | write(popup auto, positioner 120x40)',
			'remeasuring#2(from 120x40) | runs 2 | measure#2',
			'morphing#2(120x40 -> 200x90) | runs 2 | write(popup 120x40, positioner 200x90) | await-frame#2',
			'pinned#2(200x90) | runs 2 | write(popup 200x90, positioner 200x90) | await-frame#2',
			'pinned#2(200x90) | runs 2 | await-animations#2',
			'auto(200x90) | runs 2 | write(popup auto, positioner 200x90)',
		]);
	});

	it('reads the size event from a change of the popup owner: opened, swapped, closing, closed, and none for a rename', () => {
		const one = toBrnTriggerId('one');
		const two = toBrnTriggerId('two');
		expect([
			brnPopoverSizeEventOf({ kind: 'moved', from: null, to: one }),
			brnPopoverSizeEventOf({ kind: 'moved', from: one, to: two }),
			brnPopoverSizeEventOf({ kind: 'unowned-open' }),
			brnPopoverSizeEventOf({ kind: 'renamed', from: one, to: two }),
			brnPopoverSizeEventOf({ kind: 'closing' }),
			brnPopoverSizeEventOf({ kind: 'closed' }),
		]).toEqual([
			{ type: 'popup-opened' },
			{ type: 'content-swapped' },
			{ type: 'popup-opened' },
			null,
			{ type: 'popup-closing' },
			{ type: 'popup-closed' },
		]);
	});

	it('anchors a sized popup from its bottom edge on the top side and from its right edge on the left side', () => {
		const none = { position: null, top: null, right: null, bottom: null, left: null };
		expect(brnPopoverPopupAnchoring(true, 'top')).toEqual({ ...none, position: 'absolute', bottom: '0', left: '0' });
		expect(brnPopoverPopupAnchoring(true, 'left')).toEqual({ ...none, position: 'absolute', top: '0', right: '0' });
		expect(brnPopoverPopupAnchoring(true, 'bottom')).toEqual(none);
		expect(brnPopoverPopupAnchoring(true, 'right')).toEqual(none);
		expect(brnPopoverPopupAnchoring(true, null)).toEqual(none);
		expect(brnPopoverPopupAnchoring(false, 'top')).toEqual(none);
	});

	it('calls a box with no width or no height empty', () => {
		expect([box(0, 10), box(10, 0), box(0, 0), box(1, 1)].map(brnPopoverSizeIsEmpty)).toEqual([
			true,
			true,
			true,
			false,
		]);
	});

	it('turns the end of an animation wait into the event for its run, by outcome', () => {
		expect(brnPopoverSizeWaitEnded(3, 'completed')).toEqual({ type: 'animations-finished', run: 3 });
		expect(brnPopoverSizeWaitEnded(4, 'interrupted')).toEqual({ type: 'animations-interrupted', run: 4 });
	});
});

function literalsOf(source: string, from: string, to: string, pattern: RegExp): string[] {
	const start = source.indexOf(from);
	return [...source.slice(start, source.indexOf(to, start)).matchAll(pattern)].map((match) => match[1] ?? '');
}

describe('brnPopoverSize model table', () => {
	let source = '';

	beforeAll(async () => {
		source = await commands.readFile('popover-next/src/lib/model/brn-popover-size.ts');
	});

	it('has a row for every declared BrnPopoverSizing kind, and no other', () => {
		const kinds = literalsOf(
			source,
			'export type BrnPopoverSizing',
			'export interface BrnPopoverSizeState',
			/kind: '([^']+)'/g,
		);
		expect(Object.keys(rows).sort()).toEqual([...new Set(kinds)].sort());
		expect((Object.keys(rows) as Kind[]).map((kind) => rows[kind].kind)).toEqual(Object.keys(rows));
	});

	it('has a column for every declared BrnPopoverSizeEvent type, and no other', () => {
		const types = literalsOf(
			source,
			'export type BrnPopoverSizeEvent',
			'export type BrnPopoverSizeOutsideEvent',
			/type: '([^']+)'/g,
		);
		const sent = (Object.keys(columns) as ColumnName[]).map((name) => columns[name].event.type);
		expect([...new Set(sent)].sort()).toEqual([...new Set(types)].sort());
	});

	it('has a column for every value of every context setting', () => {
		const settings = ['BrnPopoverSizeMorphFrom', 'BrnPopoverSizeEmptyMeasure', 'BrnPopoverSizeWhileClosing'].flatMap(
			(name) => literalsOf(source, `export type ${name}`, ';', /'([^']+)'/g),
		);
		const used = (Object.keys(columns) as ColumnName[]).flatMap((name) => Object.values(columns[name].context));
		expect([...new Set(used)].sort()).toEqual([...settings].sort());
	});

	it('gives one outcome for every pair of a kind and a column', () => {
		const pairs = (Object.keys(table) as Kind[]).flatMap((kind) => Object.keys(table[kind]));
		expect(pairs).toHaveLength(Object.keys(rows).length * Object.keys(columns).length);
	});
});
