import { brnPx } from '@spartan-ng/brain/core';
import { commands } from 'vitest/browser';
import { toBrnTriggerId } from './brn-popover-model';
import {
	BRN_POPOVER_AUTO_RESIZE,
	BRN_POPOVER_FIXED_SIZE,
	type BrnPopoverSizeBox,
	type BrnPopoverSizeCommand,
	type BrnPopoverSizeContext,
	type BrnPopoverSizeEvent,
	type BrnPopoverSizeMethod,
	type BrnPopoverSizeStep,
	type BrnPopoverSizing,
	brnPopoverSizeEventOf,
	brnPopoverSizeFrameEnded,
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

const METHODS: Record<BrnPopoverSizeMethod, BrnPopoverSizeContext> = {
	'auto-resize': BRN_POPOVER_AUTO_RESIZE,
	'fixed-size': BRN_POPOVER_FIXED_SIZE,
};

const rows = {
	unsized: { kind: 'unsized' },
	resting: { kind: 'resting' },
	'unmeasured, nothing shown': { kind: 'unmeasured', run: RUN, shown: { kind: 'none' } },
	'unmeasured, size shown': { kind: 'unmeasured', run: RUN, shown: { kind: 'sized', size: OLD } },
	auto: { kind: 'auto', size: OLD },
	'remeasuring, popup fixed': { kind: 'remeasuring', from: OLD, popup: 'fixed', run: RUN },
	'remeasuring, popup released': { kind: 'remeasuring', from: OLD, popup: 'released', run: RUN },
	'remeasuring, popup pinned': { kind: 'remeasuring', from: OLD, popup: 'pinned', run: RUN },
	morphing: { kind: 'morphing', from: OLD, to: NEW, run: RUN },
	pinned: { kind: 'pinned', size: NEW, run: RUN },
	kept: { kind: 'kept', size: OLD },
	held: { kind: 'held', size: OLD },
} satisfies Record<string, BrnPopoverSizing>;

type Row = keyof typeof rows;

const measured = (run: number, rendered: BrnPopoverSizeBox, natural: BrnPopoverSizeBox): BrnPopoverSizeEvent => ({
	type: 'content-measured',
	run,
	rendered,
	natural,
});

const columns = {
	'viewport registered, open': { type: 'viewport-registered', open: true },
	'viewport registered, closed': { type: 'viewport-registered', open: false },
	'viewport removed': { type: 'viewport-removed' },
	'popup opened': { type: 'popup-opened' },
	'content swapped': { type: 'content-swapped' },
	'content mutated': { type: 'content-mutated' },
	'payload changed': { type: 'payload-changed' },
	'layout resized': { type: 'layout-resized' },
	'popup closing': { type: 'popup-closing' },
	'popup closed': { type: 'popup-closed' },
	'content measured': measured(RUN, SHOWN, NEW),
	'content measured, nothing rendered': measured(RUN, EMPTY, NEW),
	'content measured empty': measured(RUN, SHOWN, EMPTY),
	'content measured at the size it heads to': measured(RUN, SHOWN, OLD),
	'content measured for a stale run': measured(STALE, SHOWN, NEW),
	'measure skipped': { type: 'measure-skipped', run: RUN },
	'measure skipped for a stale run': { type: 'measure-skipped', run: STALE },
	'frame refused': { type: 'frame-refused', run: RUN },
	'frame refused for a stale run': { type: 'frame-refused', run: STALE },
	'frame painted': { type: 'frame-painted', run: RUN },
	'frame painted for a stale run': { type: 'frame-painted', run: STALE },
	'animations finished': { type: 'animations-finished', run: RUN },
	'animations finished for a stale run': { type: 'animations-finished', run: STALE },
	'animations interrupted': { type: 'animations-interrupted', run: RUN },
	'animations interrupted for a stale run': { type: 'animations-interrupted', run: STALE },
} satisfies Record<string, BrnPopoverSizeEvent>;

type ColumnName = keyof typeof columns;

type Outcome = string | Readonly<Record<BrnPopoverSizeMethod, string>>;

const size = ({ width, height }: BrnPopoverSizeBox) => `${width}x${height}`;

function describeSizing(sizing: BrnPopoverSizing): string {
	switch (sizing.kind) {
		case 'unsized':
		case 'resting': {
			return sizing.kind;
		}
		case 'unmeasured': {
			return `unmeasured#${sizing.run}(${sizing.shown.kind === 'sized' ? `shown ${size(sizing.shown.size)}` : 'nothing shown'})`;
		}
		case 'auto':
		case 'kept':
		case 'held': {
			return `${sizing.kind}(${size(sizing.size)})`;
		}
		case 'remeasuring': {
			return `remeasuring#${sizing.run}(from ${size(sizing.from)}, popup ${sizing.popup})`;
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

function expected(outcome: Outcome, method: BrnPopoverSizeMethod): string {
	return typeof outcome === 'string' ? outcome : outcome[method];
}

const table: Record<Row, Record<ColumnName, Outcome>> = {
	unsized: {
		'viewport registered, open': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'viewport registered, closed': 'resting | runs 3',
		'viewport removed': 'unsized | runs 3',
		'popup opened': 'unsized | runs 3',
		'content swapped': 'unsized | runs 3',
		'content mutated': 'unsized | runs 3',
		'payload changed': 'unsized | runs 3',
		'layout resized': 'unsized | runs 3',
		'popup closing': 'unsized | runs 3',
		'popup closed': 'unsized | runs 3',
		'content measured': 'unsized | runs 3',
		'content measured, nothing rendered': 'unsized | runs 3',
		'content measured empty': 'unsized | runs 3',
		'content measured at the size it heads to': 'unsized | runs 3',
		'content measured for a stale run': 'unsized | runs 3',
		'measure skipped': 'unsized | runs 3',
		'measure skipped for a stale run': 'unsized | runs 3',
		'frame refused': 'unsized | runs 3',
		'frame refused for a stale run': 'unsized | runs 3',
		'frame painted': 'unsized | runs 3',
		'frame painted for a stale run': 'unsized | runs 3',
		'animations finished': 'unsized | runs 3',
		'animations finished for a stale run': 'unsized | runs 3',
		'animations interrupted': 'unsized | runs 3',
		'animations interrupted for a stale run': 'unsized | runs 3',
	},
	resting: {
		'viewport registered, open': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'viewport registered, closed': 'resting | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'content swapped': 'resting | runs 3',
		'content mutated': 'resting | runs 3',
		'payload changed': 'resting | runs 3',
		'layout resized': 'resting | runs 3',
		'popup closing': 'resting | runs 3',
		'popup closed': 'resting | runs 3',
		'content measured': 'resting | runs 3',
		'content measured, nothing rendered': 'resting | runs 3',
		'content measured empty': 'resting | runs 3',
		'content measured at the size it heads to': 'resting | runs 3',
		'content measured for a stale run': 'resting | runs 3',
		'measure skipped': 'resting | runs 3',
		'measure skipped for a stale run': 'resting | runs 3',
		'frame refused': 'resting | runs 3',
		'frame refused for a stale run': 'resting | runs 3',
		'frame painted': 'resting | runs 3',
		'frame painted for a stale run': 'resting | runs 3',
		'animations finished': 'resting | runs 3',
		'animations finished for a stale run': 'resting | runs 3',
		'animations interrupted': 'resting | runs 3',
		'animations interrupted for a stale run': 'resting | runs 3',
	},
	'unmeasured, nothing shown': {
		'viewport registered, open': 'unmeasured#3(nothing shown) | runs 3',
		'viewport registered, closed': 'unmeasured#3(nothing shown) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'unmeasured#3(nothing shown) | runs 3',
		'content swapped': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'content mutated': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'payload changed': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(nothing shown) | runs 4 | measure#4',
		'popup closing': 'unmeasured#3(nothing shown) | runs 3',
		'popup closed': 'resting | runs 3',
		'content measured': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured, nothing rendered': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured empty': {
			'auto-resize': 'auto(0x0) | runs 3 | write(popup auto, positioner 0x0)',
			'fixed-size': 'unmeasured#3(nothing shown) | runs 3',
		},
		'content measured at the size it heads to': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'content measured for a stale run': 'unmeasured#3(nothing shown) | runs 3',
		'measure skipped': 'resting | runs 3',
		'measure skipped for a stale run': 'unmeasured#3(nothing shown) | runs 3',
		'frame refused': 'unmeasured#3(nothing shown) | runs 3',
		'frame refused for a stale run': 'unmeasured#3(nothing shown) | runs 3',
		'frame painted': 'unmeasured#3(nothing shown) | runs 3',
		'frame painted for a stale run': 'unmeasured#3(nothing shown) | runs 3',
		'animations finished': 'unmeasured#3(nothing shown) | runs 3',
		'animations finished for a stale run': 'unmeasured#3(nothing shown) | runs 3',
		'animations interrupted': 'unmeasured#3(nothing shown) | runs 3',
		'animations interrupted for a stale run': 'unmeasured#3(nothing shown) | runs 3',
	},
	'unmeasured, size shown': {
		'viewport registered, open': 'unmeasured#3(shown 120x40) | runs 3',
		'viewport registered, closed': 'unmeasured#3(shown 120x40) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'unmeasured#3(shown 120x40) | runs 3',
		'content swapped': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'content mutated': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'payload changed': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'popup closing': 'unmeasured#3(shown 120x40) | runs 3',
		'popup closed': 'resting | runs 3',
		'content measured': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured, nothing rendered': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'content measured empty': {
			'auto-resize': 'auto(0x0) | runs 3 | write(popup auto, positioner 0x0)',
			'fixed-size': 'kept(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'content measured at the size it heads to': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'content measured for a stale run': 'unmeasured#3(shown 120x40) | runs 3',
		'measure skipped': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'measure skipped for a stale run': 'unmeasured#3(shown 120x40) | runs 3',
		'frame refused': 'unmeasured#3(shown 120x40) | runs 3',
		'frame refused for a stale run': 'unmeasured#3(shown 120x40) | runs 3',
		'frame painted': 'unmeasured#3(shown 120x40) | runs 3',
		'frame painted for a stale run': 'unmeasured#3(shown 120x40) | runs 3',
		'animations finished': 'unmeasured#3(shown 120x40) | runs 3',
		'animations finished for a stale run': 'unmeasured#3(shown 120x40) | runs 3',
		'animations interrupted': 'unmeasured#3(shown 120x40) | runs 3',
		'animations interrupted for a stale run': 'unmeasured#3(shown 120x40) | runs 3',
	},
	auto: {
		'viewport registered, open': 'auto(120x40) | runs 3',
		'viewport registered, closed': 'auto(120x40) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'auto(120x40) | runs 3',
			'fixed-size': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'popup closed': 'resting | runs 3',
		'content measured': 'auto(120x40) | runs 3',
		'content measured, nothing rendered': 'auto(120x40) | runs 3',
		'content measured empty': 'auto(120x40) | runs 3',
		'content measured at the size it heads to': 'auto(120x40) | runs 3',
		'content measured for a stale run': 'auto(120x40) | runs 3',
		'measure skipped': 'auto(120x40) | runs 3',
		'measure skipped for a stale run': 'auto(120x40) | runs 3',
		'frame refused': 'auto(120x40) | runs 3',
		'frame refused for a stale run': 'auto(120x40) | runs 3',
		'frame painted': 'auto(120x40) | runs 3',
		'frame painted for a stale run': 'auto(120x40) | runs 3',
		'animations finished': 'auto(120x40) | runs 3',
		'animations finished for a stale run': 'auto(120x40) | runs 3',
		'animations interrupted': 'auto(120x40) | runs 3',
		'animations interrupted for a stale run': 'auto(120x40) | runs 3',
	},
	'remeasuring, popup fixed': {
		'viewport registered, open': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'viewport registered, closed': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 120x40, popup fixed) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40, popup fixed) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 120x40, popup fixed) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 120x40, popup fixed) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
			'fixed-size': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'popup closed': 'resting | runs 3',
		'content measured': {
			'auto-resize': 'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
			'fixed-size': 'morphing#3(150x60 -> 200x90) | runs 3 | write(popup 150x60, positioner 200x90) | await-frame#3',
		},
		'content measured, nothing rendered': {
			'auto-resize': 'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
			'fixed-size': 'morphing#3(200x90 -> 200x90) | runs 3 | write(popup 200x90, positioner 200x90) | await-frame#3',
		},
		'content measured empty': {
			'auto-resize': 'morphing#3(120x40 -> 0x0) | runs 3 | write(popup 120x40, positioner 0x0) | await-frame#3',
			'fixed-size': 'kept(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'content measured at the size it heads to': {
			'auto-resize': 'morphing#3(120x40 -> 120x40) | runs 3 | write(popup 120x40, positioner 120x40) | await-frame#3',
			'fixed-size': 'morphing#3(150x60 -> 120x40) | runs 3 | write(popup 150x60, positioner 120x40) | await-frame#3',
		},
		'content measured for a stale run': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'measure skipped': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'measure skipped for a stale run': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'frame refused': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'frame refused for a stale run': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'frame painted': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'frame painted for a stale run': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'animations finished': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'animations finished for a stale run': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'animations interrupted': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
		'animations interrupted for a stale run': 'remeasuring#3(from 120x40, popup fixed) | runs 3',
	},
	'remeasuring, popup pinned': {
		'viewport registered, open': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'viewport registered, closed': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
			'fixed-size': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'popup closed': 'resting | runs 3',
		'content measured': {
			'auto-resize': 'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
			'fixed-size': 'morphing#3(150x60 -> 200x90) | runs 3 | write(popup 150x60, positioner 200x90) | await-frame#3',
		},
		'content measured, nothing rendered': {
			'auto-resize': 'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
			'fixed-size': 'morphing#3(200x90 -> 200x90) | runs 3 | write(popup 200x90, positioner 200x90) | await-frame#3',
		},
		'content measured empty': {
			'auto-resize': 'morphing#3(120x40 -> 0x0) | runs 3 | write(popup 120x40, positioner 0x0) | await-frame#3',
			'fixed-size': 'kept(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'content measured at the size it heads to':
			'pinned#3(120x40) | runs 3 | write(popup 120x40, positioner 120x40) | await-frame#3',
		'content measured for a stale run': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'measure skipped': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'measure skipped for a stale run': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'frame refused': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'frame refused for a stale run': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'frame painted': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'frame painted for a stale run': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'animations finished': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'animations finished for a stale run': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'animations interrupted': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
		'animations interrupted for a stale run': 'remeasuring#3(from 120x40, popup pinned) | runs 3',
	},
	'remeasuring, popup released': {
		'viewport registered, open': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'viewport registered, closed': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 120x40, popup released) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 120x40) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'remeasuring#3(from 120x40, popup released) | runs 3',
			'fixed-size': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'popup closed': 'resting | runs 3',
		'content measured':
			'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
		'content measured, nothing rendered':
			'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
		'content measured empty': {
			'auto-resize': 'morphing#3(120x40 -> 0x0) | runs 3 | write(popup 120x40, positioner 0x0) | await-frame#3',
			'fixed-size': 'kept(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'content measured at the size it heads to': 'auto(120x40) | runs 3',
		'content measured for a stale run': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'measure skipped': 'auto(120x40) | runs 3 | write(popup auto, positioner 120x40)',
		'measure skipped for a stale run': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'frame refused': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'frame refused for a stale run': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'frame painted': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'frame painted for a stale run': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'animations finished': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'animations finished for a stale run': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'animations interrupted': 'remeasuring#3(from 120x40, popup released) | runs 3',
		'animations interrupted for a stale run': 'remeasuring#3(from 120x40, popup released) | runs 3',
	},
	morphing: {
		'viewport registered, open': 'morphing#3(120x40 -> 200x90) | runs 3',
		'viewport registered, closed': 'morphing#3(120x40 -> 200x90) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 200x90, popup fixed) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 200x90, popup fixed) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 200x90, popup fixed) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 200x90, popup fixed) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 200x90) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'morphing#3(120x40 -> 200x90) | runs 3',
			'fixed-size': 'held(200x90) | runs 3 | write(popup 200x90, positioner 200x90)',
		},
		'popup closed': 'resting | runs 3',
		'content measured': 'morphing#3(120x40 -> 200x90) | runs 3',
		'content measured, nothing rendered': 'morphing#3(120x40 -> 200x90) | runs 3',
		'content measured empty': 'morphing#3(120x40 -> 200x90) | runs 3',
		'content measured at the size it heads to': 'morphing#3(120x40 -> 200x90) | runs 3',
		'content measured for a stale run': 'morphing#3(120x40 -> 200x90) | runs 3',
		'measure skipped': 'morphing#3(120x40 -> 200x90) | runs 3',
		'measure skipped for a stale run': 'morphing#3(120x40 -> 200x90) | runs 3',
		'frame refused': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'frame refused for a stale run': 'morphing#3(120x40 -> 200x90) | runs 3',
		'frame painted': 'pinned#3(200x90) | runs 3 | write(popup 200x90, positioner 200x90) | await-frame#3',
		'frame painted for a stale run': 'morphing#3(120x40 -> 200x90) | runs 3',
		'animations finished': 'morphing#3(120x40 -> 200x90) | runs 3',
		'animations finished for a stale run': 'morphing#3(120x40 -> 200x90) | runs 3',
		'animations interrupted': 'morphing#3(120x40 -> 200x90) | runs 3',
		'animations interrupted for a stale run': 'morphing#3(120x40 -> 200x90) | runs 3',
	},
	pinned: {
		'viewport registered, open': 'pinned#3(200x90) | runs 3',
		'viewport registered, closed': 'pinned#3(200x90) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 200x90, popup pinned) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 200x90, popup pinned) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 200x90, popup pinned) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 200x90, popup pinned) | runs 4 | measure#4',
		'layout resized': 'unmeasured#4(shown 200x90) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'pinned#3(200x90) | runs 3',
			'fixed-size': 'held(200x90) | runs 3 | write(popup 200x90, positioner 200x90)',
		},
		'popup closed': 'resting | runs 3',
		'content measured': 'pinned#3(200x90) | runs 3',
		'content measured, nothing rendered': 'pinned#3(200x90) | runs 3',
		'content measured empty': 'pinned#3(200x90) | runs 3',
		'content measured at the size it heads to': 'pinned#3(200x90) | runs 3',
		'content measured for a stale run': 'pinned#3(200x90) | runs 3',
		'measure skipped': 'pinned#3(200x90) | runs 3',
		'measure skipped for a stale run': 'pinned#3(200x90) | runs 3',
		'frame refused': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'frame refused for a stale run': 'pinned#3(200x90) | runs 3',
		'frame painted': 'pinned#3(200x90) | runs 3 | await-animations#3',
		'frame painted for a stale run': 'pinned#3(200x90) | runs 3',
		'animations finished': 'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		'animations finished for a stale run': 'pinned#3(200x90) | runs 3',
		'animations interrupted': 'pinned#3(200x90) | runs 3 | await-animations#3',
		'animations interrupted for a stale run': 'pinned#3(200x90) | runs 3',
	},
	kept: {
		'viewport registered, open': 'kept(120x40) | runs 3',
		'viewport registered, closed': 'kept(120x40) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'content swapped': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'content mutated': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'payload changed': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'layout resized': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'popup closing': {
			'auto-resize': 'kept(120x40) | runs 3',
			'fixed-size': 'held(120x40) | runs 3 | write(popup 120x40, positioner 120x40)',
		},
		'popup closed': 'resting | runs 3',
		'content measured': 'kept(120x40) | runs 3',
		'content measured, nothing rendered': 'kept(120x40) | runs 3',
		'content measured empty': 'kept(120x40) | runs 3',
		'content measured at the size it heads to': 'kept(120x40) | runs 3',
		'content measured for a stale run': 'kept(120x40) | runs 3',
		'measure skipped': 'kept(120x40) | runs 3',
		'measure skipped for a stale run': 'kept(120x40) | runs 3',
		'frame refused': 'kept(120x40) | runs 3',
		'frame refused for a stale run': 'kept(120x40) | runs 3',
		'frame painted': 'kept(120x40) | runs 3',
		'frame painted for a stale run': 'kept(120x40) | runs 3',
		'animations finished': 'kept(120x40) | runs 3',
		'animations finished for a stale run': 'kept(120x40) | runs 3',
		'animations interrupted': 'kept(120x40) | runs 3',
		'animations interrupted for a stale run': 'kept(120x40) | runs 3',
	},
	held: {
		'viewport registered, open': 'held(120x40) | runs 3',
		'viewport registered, closed': 'held(120x40) | runs 3',
		'viewport removed': 'unsized | runs 3 | write(popup unset, positioner unset)',
		'popup opened': 'remeasuring#4(from 120x40, popup pinned) | runs 4 | measure#4',
		'content swapped': 'held(120x40) | runs 3',
		'content mutated': 'held(120x40) | runs 3',
		'payload changed': 'held(120x40) | runs 3',
		'layout resized': 'held(120x40) | runs 3',
		'popup closing': 'held(120x40) | runs 3',
		'popup closed': 'resting | runs 3',
		'content measured': 'held(120x40) | runs 3',
		'content measured, nothing rendered': 'held(120x40) | runs 3',
		'content measured empty': 'held(120x40) | runs 3',
		'content measured at the size it heads to': 'held(120x40) | runs 3',
		'content measured for a stale run': 'held(120x40) | runs 3',
		'measure skipped': 'held(120x40) | runs 3',
		'measure skipped for a stale run': 'held(120x40) | runs 3',
		'frame refused': 'held(120x40) | runs 3',
		'frame refused for a stale run': 'held(120x40) | runs 3',
		'frame painted': 'held(120x40) | runs 3',
		'frame painted for a stale run': 'held(120x40) | runs 3',
		'animations finished': 'held(120x40) | runs 3',
		'animations finished for a stale run': 'held(120x40) | runs 3',
		'animations interrupted': 'held(120x40) | runs 3',
		'animations interrupted for a stale run': 'held(120x40) | runs 3',
	},
};

const cases = (Object.keys(rows) as Row[]).flatMap((row) =>
	(Object.keys(columns) as ColumnName[]).flatMap((column) =>
		(Object.keys(METHODS) as BrnPopoverSizeMethod[]).map((method) => ({ row, column, method })),
	),
);

describe('brnPopoverSize model', () => {
	it.each(Object.keys(rows) as Row[])('from %s decides every column, and no other', (row) => {
		expect(Object.keys(table[row]).sort()).toEqual(Object.keys(columns).sort());
	});

	it.each(cases)('from $row, $column with $method gives the listed state and commands', ({ row, column, method }) => {
		const step = nextBrnPopoverSizeState({ sizing: rows[row], runs: RUN }, columns[column], METHODS[method]);
		expect(describeStep(step)).toEqual(expected(table[row][column], method));
	});

	it('lists an outcome per method only where the two methods differ', () => {
		const split = (Object.keys(table) as Row[]).flatMap((row) =>
			(Object.keys(columns) as ColumnName[]).filter((column) => {
				const outcome = table[row][column];
				return typeof outcome !== 'string' && outcome['auto-resize'] === outcome['fixed-size'];
			}),
		);
		expect(split).toEqual([]);
	});

	it('starts unsized, with no run [ng-27]', () => {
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
			const step = nextBrnPopoverSizeState(state, event, BRN_POPOVER_AUTO_RESIZE);
			steps.push(describeStep(step));
			state = step.state;
		}
		expect(steps).toEqual([
			'unmeasured#1(nothing shown) | runs 1 | measure#1',
			'auto(120x40) | runs 1 | write(popup auto, positioner 120x40)',
			'remeasuring#2(from 120x40, popup released) | runs 2 | measure#2',
			'morphing#2(120x40 -> 200x90) | runs 2 | write(popup 120x40, positioner 200x90) | await-frame#2',
			'pinned#2(200x90) | runs 2 | write(popup 200x90, positioner 200x90) | await-frame#2',
			'pinned#2(200x90) | runs 2 | await-animations#2',
			'auto(200x90) | runs 2 | write(popup auto, positioner 200x90)',
		]);
	});

	it('keeps a released popup auto when a re-measure right after opening finds the size it already has', () => {
		const events: readonly BrnPopoverSizeEvent[] = [
			{ type: 'viewport-registered', open: false },
			{ type: 'popup-opened' },
			measured(1, EMPTY, OLD),
			{ type: 'content-mutated' },
			measured(2, OLD, OLD),
			{ type: 'popup-closing' },
		];
		const steps: string[] = [];
		let state = initialBrnPopoverSizeState();
		for (const event of events) {
			const step = nextBrnPopoverSizeState(state, event, BRN_POPOVER_FIXED_SIZE);
			steps.push(describeStep(step));
			state = step.state;
		}
		expect(steps).toEqual([
			'resting | runs 0',
			'unmeasured#1(nothing shown) | runs 1 | measure#1',
			'auto(120x40) | runs 1 | write(popup auto, positioner 120x40)',
			'remeasuring#2(from 120x40, popup released) | runs 2 | measure#2',
			'auto(120x40) | runs 2',
			'held(120x40) | runs 2 | write(popup 120x40, positioner 120x40)',
		]);
	});

	it('lets a re-measure late in a switch finish the running transition instead of starting one from the size on screen', () => {
		const late = box(199.984, 89.99);
		const events: readonly BrnPopoverSizeEvent[] = [
			{ type: 'viewport-registered', open: true },
			measured(1, EMPTY, OLD),
			{ type: 'content-swapped' },
			measured(2, OLD, NEW),
			{ type: 'frame-painted', run: 2 },
			{ type: 'frame-painted', run: 2 },
			{ type: 'content-mutated' },
			measured(3, late, NEW),
			{ type: 'animations-finished', run: 2 },
			{ type: 'frame-painted', run: 3 },
			{ type: 'animations-finished', run: 3 },
		];
		const steps: string[] = [];
		let state = initialBrnPopoverSizeState();
		for (const event of events) {
			const step = nextBrnPopoverSizeState(state, event, BRN_POPOVER_FIXED_SIZE);
			steps.push(describeStep(step));
			state = step.state;
		}
		expect(steps).toEqual([
			'unmeasured#1(nothing shown) | runs 1 | measure#1',
			'auto(120x40) | runs 1 | write(popup auto, positioner 120x40)',
			'remeasuring#2(from 120x40, popup released) | runs 2 | measure#2',
			'morphing#2(120x40 -> 200x90) | runs 2 | write(popup 120x40, positioner 200x90) | await-frame#2',
			'pinned#2(200x90) | runs 2 | write(popup 200x90, positioner 200x90) | await-frame#2',
			'pinned#2(200x90) | runs 2 | await-animations#2',
			'remeasuring#3(from 200x90, popup pinned) | runs 3 | measure#3',
			'pinned#3(200x90) | runs 3 | write(popup 200x90, positioner 200x90) | await-frame#3',
			'pinned#3(200x90) | runs 3',
			'pinned#3(200x90) | runs 3 | await-animations#3',
			'auto(200x90) | runs 3 | write(popup auto, positioner 200x90)',
		]);
	});

	it('morphs again from the size on screen when a re-measure comes before the new size is written', () => {
		const events: readonly BrnPopoverSizeEvent[] = [
			{ type: 'viewport-registered', open: true },
			measured(1, EMPTY, OLD),
			{ type: 'content-swapped' },
			measured(2, OLD, NEW),
			{ type: 'content-mutated' },
			measured(3, OLD, NEW),
		];
		const steps: string[] = [];
		let state = initialBrnPopoverSizeState();
		for (const event of events) {
			const step = nextBrnPopoverSizeState(state, event, BRN_POPOVER_FIXED_SIZE);
			steps.push(describeStep(step));
			state = step.state;
		}
		expect(steps.slice(3)).toEqual([
			'morphing#2(120x40 -> 200x90) | runs 2 | write(popup 120x40, positioner 200x90) | await-frame#2',
			'remeasuring#3(from 200x90, popup fixed) | runs 3 | measure#3',
			'morphing#3(120x40 -> 200x90) | runs 3 | write(popup 120x40, positioner 200x90) | await-frame#3',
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

	it('settles at once when no frame can be awaited: a refused frame wait is the frame-refused event', () => {
		expect(brnPopoverSizeFrameEnded(RUN, 'completed')).toEqual({ type: 'frame-painted', run: RUN });
		expect(brnPopoverSizeFrameEnded(RUN, 'refused')).toEqual({ type: 'frame-refused', run: RUN });
		const step = nextBrnPopoverSizeState(
			{ sizing: rows.morphing, runs: RUN },
			brnPopoverSizeFrameEnded(RUN, 'refused'),
			BRN_POPOVER_AUTO_RESIZE,
		);
		expect(describeStep(step)).toBe('auto(200x90) | runs 3 | write(popup auto, positioner 200x90)');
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
			'export type BrnPopoverSizing =',
			'export interface BrnPopoverSizeState',
			/kind: '([^']+)'/g,
		);
		const covered = (Object.keys(rows) as Row[]).map((row) => rows[row].kind);
		expect([...new Set(covered)].sort()).toEqual([...new Set(kinds)].sort());
	});

	it('has an unmeasured row for every BrnPopoverSizeShown kind', () => {
		const kinds = literalsOf(source, 'export type BrnPopoverSizeShown', ';', /kind: '([^']+)'/g);
		const covered = (Object.keys(rows) as Row[]).flatMap((row) => {
			const sizing: BrnPopoverSizing = rows[row];
			return sizing.kind === 'unmeasured' ? [sizing.shown.kind] : [];
		});
		expect(covered.sort()).toEqual([...kinds].sort());
	});

	it('has a remeasuring row for every BrnPopoverSizePopup value', () => {
		const values = literalsOf(source, 'export type BrnPopoverSizePopup', ';', /'([^']+)'/g);
		const covered = (Object.keys(rows) as Row[]).flatMap((row) => {
			const sizing: BrnPopoverSizing = rows[row];
			return sizing.kind === 'remeasuring' ? [sizing.popup] : [];
		});
		expect(covered.sort()).toEqual([...values].sort());
	});

	it('has a column for every declared BrnPopoverSizeEvent type, and no other', () => {
		const types = literalsOf(
			source,
			'export type BrnPopoverSizeEvent',
			'export type BrnPopoverSizeOutsideEvent',
			/type: '([^']+)'/g,
		);
		const sent = (Object.keys(columns) as ColumnName[]).map((name) => columns[name].type);
		expect([...new Set(sent)].sort()).toEqual([...new Set(types)].sort());
	});

	it('runs every cell under every declared BrnPopoverSizeMethod', () => {
		const methods = literalsOf(source, 'export type BrnPopoverSizeMethod', ';', /'([^']+)'/g);
		expect(Object.keys(METHODS).sort()).toEqual([...methods].sort());
		expect(cases).toHaveLength(Object.keys(rows).length * Object.keys(columns).length * methods.length);
	});
});
