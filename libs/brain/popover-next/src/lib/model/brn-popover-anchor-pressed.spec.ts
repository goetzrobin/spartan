import { brnDefaultContext } from './brn-popover-context';
import type { BrnPressedControl } from './brn-popover-focus-model';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const controlled = brnDefaultContext(true);
const uncontrolled = brnDefaultContext(false);

const area: BrnPressedControl = { kind: 'control', element: { focus: () => undefined } };
const nothing: BrnPressedControl = { kind: 'none' };

const programOpen: BrnPopoverEvent = { type: 'program-open', trigger: null };
const anchorPressed = (pressed: BrnPressedControl): BrnPopoverEvent => ({ type: 'anchor-pressed', pressed });
const openInput = (open: boolean): BrnPopoverEvent => ({ type: 'open-input', open });

function run(
	context: BrnPopoverContext,
	events: readonly BrnPopoverEvent[],
): { state: BrnPopoverState; last: BrnPopoverStep } {
	let state = initialBrnPopoverState(false, context);
	let last: BrnPopoverStep = { state, commands: [], request: null };
	for (const event of events) {
		last = nextBrnPopoverState(state, event, context);
		state = last.state;
	}
	return { state, last };
}

function pressedOf(state: BrnPopoverState): BrnPressedControl | null {
	if (state.kind !== 'closed') throw new Error(`expected a closed popover, got ${state.kind}`);
	return state.pressed;
}

describe('anchor-pressed', () => {
	it('keeps the pressed control while a controlled open is requested', () => {
		const { state } = run(controlled, [programOpen, anchorPressed(area)]);
		expect(pressedOf(state)).toBe(area);
	});

	it('remembers the pressed control after the focus when the requested open is granted', () => {
		const { state, last } = run(controlled, [programOpen, anchorPressed(area), openInput(true)]);
		expect(state.kind).toBe('open');
		const types = last.commands.map((command) => command.type);
		expect(types.indexOf('remember-focus')).toBeGreaterThanOrEqual(0);
		expect(types.indexOf('remember-pressed')).toBeGreaterThan(types.indexOf('remember-focus'));
		expect(last.commands).toContainEqual({ type: 'remember-pressed', pressed: area });
	});

	it('keeps a press on nothing that can take focus as well', () => {
		const { last } = run(controlled, [programOpen, anchorPressed(nothing), openInput(true)]);
		expect(last.commands).toContainEqual({ type: 'remember-pressed', pressed: nothing });
	});

	it('drops the press when no open is requested', () => {
		const { state } = run(controlled, [anchorPressed(area)]);
		expect(pressedOf(state)).toBeNull();
	});

	it('forgets the press of a withdrawn request when a new open is requested', () => {
		const { state, last } = run(controlled, [programOpen, anchorPressed(area), openInput(false), programOpen]);
		expect(pressedOf(state)).toBeNull();
		expect(last.commands).toEqual([]);
	});

	it('does not remember a press for an open the parent gives without a request', () => {
		const { last } = run(controlled, [anchorPressed(area), openInput(true)]);
		expect(last.commands.map((command) => command.type)).not.toContain('remember-pressed');
	});

	it('remembers the press and puts lost focus back in the popup while open', () => {
		const { last } = run(uncontrolled, [programOpen, anchorPressed(area)]);
		expect(last.commands).toEqual([
			{ type: 'remember-pressed', pressed: area },
			{ type: 'focus', target: 'popup-initial', when: 'lost', trigger: null, source: null, ring: 'browser' },
		]);
	});

	describe('while the exit animation runs', () => {
		const closing: readonly BrnPopoverEvent[] = [
			programOpen,
			openInput(true),
			{ type: 'escape-key' },
			openInput(false),
		];

		function closingPressed(state: BrnPopoverState): BrnPressedControl | null {
			if (state.kind !== 'closing') throw new Error(`expected a closing popover, got ${state.kind}`);
			return state.pressed;
		}

		it('keeps the pressed control of a controlled open requested during the exit', () => {
			const { state } = run(controlled, [...closing, programOpen, anchorPressed(area)]);
			expect(closingPressed(state)).toBe(area);
		});

		it('remembers the pressed control when the parent grants the open during the exit', () => {
			const { state, last } = run(controlled, [...closing, programOpen, anchorPressed(area), openInput(true)]);
			expect(state.kind).toBe('open');
			expect(last.commands).toContainEqual({ type: 'remember-pressed', pressed: area });
		});

		it('drops the press when no open is requested during the exit', () => {
			const { state } = run(controlled, [...closing, anchorPressed(area)]);
			expect(closingPressed(state)).toBeNull();
		});

		it('forgets the press of an earlier request when a new open is requested during the exit', () => {
			const { state } = run(controlled, [...closing, programOpen, anchorPressed(area), openInput(false), programOpen]);
			expect(closingPressed(state)).toBeNull();
		});

		it('keeps the press of a pending request when the exit ends before the parent answers', () => {
			const { state, last } = run(controlled, [
				...closing,
				programOpen,
				anchorPressed(area),
				{ type: 'exit-finished' },
				openInput(true),
			]);
			expect(state.kind).toBe('open');
			expect(last.commands).toContainEqual({ type: 'remember-pressed', pressed: area });
		});
	});
});
