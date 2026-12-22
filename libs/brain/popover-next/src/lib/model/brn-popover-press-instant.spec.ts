import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverInstant } from './brn-popover-derived';
import type {
	BrnCloseBy,
	BrnHoverVia,
	BrnInstantRule,
	BrnPopoverChangeReason,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnPressAction,
	BrnPressInput,
} from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnPressCloseInstant, type BrnPopoverInstant } from './brn-popover-press-instant';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const T1 = toBrnTriggerId('t1');
const T2 = toBrnTriggerId('t2');
const free = brnDefaultContext(false);

const RULES = ['press-popup', 'menubar-popup', 'hover-popup', 'none'] as const satisfies readonly BrnInstantRule[];
const INPUTS = ['mouse', 'touch', 'pen', 'keyboard'] as const satisfies readonly BrnPressInput[];
const ACTIONS = ['activate', 'list-navigation', 'switch'] as const satisfies readonly BrnPressAction[];
const REASONS = [
	'trigger-press',
	'trigger-hover',
	'trigger-focus',
	'outside-press',
	'escape-key',
	'close-press',
	'swipe',
	'focus-out',
	'imperative-action',
	'disabled',
	'sibling-open',
	'none',
	'scroll',
	'window-resize',
	'cancel-open',
	'item-press',
	'input-change',
	'input-press',
	'input-clear',
	'list-navigation',
	'close-watcher',
] as const satisfies readonly BrnPopoverChangeReason[];

const everyRule: Exclude<BrnInstantRule, (typeof RULES)[number]> extends never ? true : false = true;
const everyInput: Exclude<BrnPressInput, (typeof INPUTS)[number]> extends never ? true : false = true;
const everyAction: Exclude<BrnPressAction, (typeof ACTIONS)[number]> extends never ? true : false = true;
const everyReason: Exclude<BrnPopoverChangeReason, (typeof REASONS)[number]> extends never ? true : false = true;

type Rule = (typeof RULES)[number];
type Row = Record<Rule, BrnPopoverInstant | null>;

function run(events: BrnPopoverEvent[]): BrnPopoverState {
	return events.reduce(
		(state, event) => nextBrnPopoverState(state, event, free).state,
		initialBrnPopoverState(false, free),
	);
}

function press(input: BrnPressInput, action: BrnPressAction, trigger = T1): BrnPopoverEvent {
	return { type: 'trigger-press', trigger, input, action, release: 'consumed' };
}

function instants(state: BrnPopoverState): Row {
	return {
		'press-popup': brnPopoverInstant(state, 'press-popup'),
		'menubar-popup': brnPopoverInstant(state, 'menubar-popup'),
		'hover-popup': brnPopoverInstant(state, 'hover-popup'),
		none: brnPopoverInstant(state, 'none'),
	};
}

function expectedPressOpen(input: BrnPressInput, action: BrnPressAction): Row {
	const click = input === 'keyboard' ? 'click' : null;
	return {
		'press-popup': click,
		'menubar-popup': action === 'activate' ? click : 'group',
		'hover-popup': null,
		none: null,
	};
}

const HOVER_OPEN: readonly { via: BrnHoverVia; row: Row }[] = [
	{ via: 'hover', row: { 'press-popup': null, 'menubar-popup': 'group', 'hover-popup': null, none: null } },
	{ via: 'focus', row: { 'press-popup': null, 'menubar-popup': 'group', 'hover-popup': 'focus', none: null } },
];

const REQUEST_CLOSE: Record<(typeof REASONS)[number], { press: Row['press-popup']; menubar: Row['menubar-popup'] }> = {
	'trigger-press': { press: null, menubar: null },
	'trigger-hover': { press: null, menubar: 'group' },
	'trigger-focus': { press: null, menubar: 'group' },
	'outside-press': { press: null, menubar: null },
	'escape-key': { press: 'dismiss', menubar: 'dismiss' },
	'close-press': { press: null, menubar: null },
	swipe: { press: null, menubar: null },
	'focus-out': { press: 'focus', menubar: 'group' },
	'imperative-action': { press: null, menubar: null },
	disabled: { press: null, menubar: null },
	'sibling-open': { press: null, menubar: 'group' },
	none: { press: null, menubar: null },
	scroll: { press: null, menubar: null },
	'window-resize': { press: null, menubar: null },
	'cancel-open': { press: null, menubar: null },
	'item-press': { press: null, menubar: null },
	'input-change': { press: null, menubar: null },
	'input-press': { press: null, menubar: null },
	'input-clear': { press: null, menubar: null },
	'list-navigation': { press: 'dismiss', menubar: 'dismiss' },
	'close-watcher': { press: 'dismiss', menubar: 'dismiss' },
};

describe('BrnPopover model, data-instant of a press by its action', () => {
	it('lists every rule, input, action and reason in its tables', () => {
		expect([everyRule, everyInput, everyAction, everyReason]).toEqual([true, true, true, true]);
		expect(Object.keys(instants(initialBrnPopoverState(false, free)))).toEqual([...RULES]);
	});

	describe.each(INPUTS)('a %s press', (input) => {
		it.each(ACTIONS)('that opens by %s gives group only under the menubar-popup rule', (action) => {
			const state = run([press(input, action)]);
			expect(state).toMatchObject({ kind: 'open', owner: { gesture: { kind: 'press', input, action } } });
			expect(instants(state)).toEqual(expectedPressOpen(input, action));
		});
	});

	it.each(HOVER_OPEN)('gives group to a $via open under the menubar-popup rule', ({ via, row }) => {
		const state = run([{ type: 'hover-enter', trigger: T1, delay: 0, via, warm: false }]);
		expect(state.kind).toBe('open');
		expect(instants(state)).toEqual(row);
	});

	it.each(ACTIONS)('keeps the %s action when a press moves the open popup to another trigger', (action) => {
		const state = run([press('mouse', 'activate'), press('keyboard', action, T2)]);
		expect(state).toMatchObject({ kind: 'open', owner: { trigger: T2, gesture: { action } } });
		expect(instants(state)['menubar-popup']).toBe('trigger-change');
	});

	it.each(ACTIONS)('keeps the %s action when a press opens the popup again while it closes', (action) => {
		const state = run([press('mouse', 'activate'), { type: 'escape-key' }, press('keyboard', action)]);
		expect(state).toMatchObject({ kind: 'open', owner: { gesture: { kind: 'press', input: 'keyboard', action } } });
		expect(instants(state)).toEqual(expectedPressOpen('keyboard', action));
	});

	it.each(REASONS)('gives a close request by %s the press rule, or group in a menubar', (reason) => {
		const by: BrnCloseBy = { kind: 'request', press: null };
		const row = REQUEST_CLOSE[reason];
		expect(brnPressCloseInstant(reason, by, 'press-popup')).toBe(row.press);
		expect(brnPressCloseInstant(reason, by, 'menubar-popup')).toBe(row.menubar);
	});

	it.each(INPUTS)('gives a %s press that closes the popup the same instant under both press rules', (input) => {
		const by: BrnCloseBy = { kind: 'request', press: input };
		const click = input === 'keyboard' ? 'click' : null;
		expect(brnPressCloseInstant('trigger-press', by, 'press-popup')).toBe(click);
		expect(brnPressCloseInstant('trigger-press', by, 'menubar-popup')).toBe(click);
	});

	it.each(REASONS)('gives nothing to a close by %s that the open prop made', (reason) => {
		const by: BrnCloseBy = { kind: 'prop', keeps: { kind: 'program', trigger: null, fallback: null, removed: null } };
		expect(brnPressCloseInstant(reason, by, 'press-popup')).toBeNull();
		expect(brnPressCloseInstant(reason, by, 'menubar-popup')).toBeNull();
	});

	it('gives group to a menubar menu that closes because the user moved to another menu', () => {
		const state = run([press('mouse', 'activate'), { type: 'focus-out' }]);
		expect(state).toMatchObject({ kind: 'closing', reason: 'focus-out' });
		expect(instants(state)).toEqual({
			'press-popup': 'focus',
			'menubar-popup': 'group',
			'hover-popup': 'focus',
			none: null,
		});
	});
});
