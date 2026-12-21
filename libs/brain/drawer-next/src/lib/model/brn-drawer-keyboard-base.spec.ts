import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { nextBrnDrawerKeyboardState } from './brn-drawer-keyboard';
import {
	type BrnDrawerKeyboardContext,
	type BrnDrawerKeyboardEvent,
	type BrnDrawerKeyboardState,
	type BrnDrawerKeyboardStep,
	brnInitialDrawerKeyboardState,
} from './brn-drawer-keyboard-model';
import type { BrnDrawerKeyboardViewportReading } from './brn-drawer-keyboard-viewport';

type El = 'root' | 'input';
type Event = BrnDrawerKeyboardEvent<El>;
type State = BrnDrawerKeyboardState<El>;

const context: BrnDrawerKeyboardContext = { open: true, modal: true, nestedOpen: false, android: false };
const keyboard: BrnDrawerKeyboardViewportReading = {
	kind: 'available',
	scale: 1,
	layoutHeight: brnPx(800),
	layoutWidth: brnPx(400),
	visualHeight: brnPx(500),
	visualTop: brnPx(0),
	smallViewportHeight: brnPx(800),
};
const point = (y: number) => ({ x: brnPx(0), y: brnPx(y) });
const opening: readonly Event[] = [
	{ type: 'opened' },
	{ type: 'viewport-attached', root: 'root' },
	{ type: 'session-read', scroll: point(0), layoutHeight: brnPx(800), layoutWidth: brnPx(400), active: null },
	{ type: 'focus-entered', field: 'input', viewport: keyboard },
];
const scrolled = (y: number): Event => ({ type: 'page-scrolled', scroll: point(y), viewport: keyboard });

function run(events: readonly Event[], from: State = brnInitialDrawerKeyboardState<El>()): BrnDrawerKeyboardStep<El> {
	return events.reduce<BrnDrawerKeyboardStep<El>>(
		(step, event) => nextBrnDrawerKeyboardState(step.state, event, context),
		{ state: from, commands: [], prevent: false },
	);
}

const types = (step: BrnDrawerKeyboardStep<El>) => step.commands.map((command) => command.type);

describe('drawer virtual keyboard base scroll', () => {
	it('ignores a base reading that arrives after the session closed between session-read and the read phase', () => {
		const closed = run([...opening.slice(0, 3), { type: 'closed' }]).state;

		const late = nextBrnDrawerKeyboardState(closed, { type: 'base-settled', scroll: point(25) }, context);

		expect(late.state).toEqual(closed);
		expect(late.commands).toEqual([]);
	});

	it('restores the window only after the base settles, and only when the page moved from the settled base', () => {
		const pending = run(opening).state;
		expect(types(nextBrnDrawerKeyboardState(pending, scrolled(25), context))).toEqual([]);

		const settled = run([{ type: 'base-settled', scroll: point(25) }], pending).state;
		expect(types(nextBrnDrawerKeyboardState(settled, scrolled(25), context))).toEqual([]);

		const moved = nextBrnDrawerKeyboardState(settled, scrolled(40), context);
		expect(moved.commands).toContainEqual({ type: 'scroll-window', x: brnPx(0), y: brnPx(25) });
	});
});
