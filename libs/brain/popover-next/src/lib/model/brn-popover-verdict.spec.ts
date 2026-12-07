import { type BrnPopoverChange, type BrnPopoverEvent, toBrnTriggerId } from './brn-popover-model';
import {
	type BrnChangeAnswer,
	type BrnChangeEvent,
	type BrnChangeVerdict,
	type BrnPendingChange,
	nextBrnChange,
} from './brn-popover-verdict';

type Start = 'none' | 'asked' | 'cancelled' | 'held' | 'other';
type EventType = BrnChangeEvent['type'];
type Pending = 'none' | 'asked' | 'cancelled' | 'held' | 'other' | 'asked+other';
type Outcome = readonly [Pending, BrnChangeVerdict, BrnPopoverEvent | null];

const closing: BrnPopoverChange = { open: false, reason: 'escape-key', trigger: toBrnTriggerId('t1') };
const another: BrnPopoverChange = { open: false, reason: 'outside-press', trigger: null };
const opening: BrnPopoverChange = { open: true, reason: 'trigger-press', trigger: toBrnTriggerId('t1') };

const entry = (request: BrnPopoverChange, answer: BrnChangeAnswer): BrnPendingChange => ({ request, answer });

const starts: { readonly [Key in Start]: readonly BrnPendingChange[] } = {
	none: [],
	asked: [entry(closing, 'none')],
	cancelled: [entry(closing, 'cancel')],
	held: [entry(closing, 'hold')],
	other: [entry(another, 'none')],
};

function kindOf(answer: BrnChangeAnswer): 'asked' | 'cancelled' | 'held' {
	switch (answer) {
		case 'none': {
			return 'asked';
		}
		case 'cancel': {
			return 'cancelled';
		}
		case 'hold': {
			return 'held';
		}
	}
}

function pendingOf(pending: readonly BrnPendingChange[]): Pending {
	const own = pending.find((change) => change.request === closing);
	const other = pending.some((change) => change.request === another);
	if (own === undefined) return other ? 'other' : 'none';
	const kind = kindOf(own.answer);
	if (!other) return kind;
	return kind === 'asked' ? 'asked+other' : kind;
}

const lateHold: BrnPopoverEvent = { type: 'hold', change: closing };

const table: { readonly [Key in Start]: { readonly [Type in EventType]: Outcome } } = {
	none: {
		asked: ['asked', 'allow', null],
		cancel: ['none', 'allow', null],
		hold: ['none', 'allow', lateHold],
		decided: ['none', 'allow', null],
	},
	asked: {
		asked: ['asked', 'allow', null],
		cancel: ['cancelled', 'allow', null],
		hold: ['held', 'allow', null],
		decided: ['none', 'allow', null],
	},
	cancelled: {
		asked: ['cancelled', 'allow', null],
		cancel: ['cancelled', 'allow', null],
		hold: ['cancelled', 'allow', null],
		decided: ['none', 'cancel', null],
	},
	held: {
		asked: ['held', 'allow', null],
		cancel: ['cancelled', 'allow', null],
		hold: ['held', 'allow', null],
		decided: ['none', 'hold', null],
	},
	other: {
		asked: ['asked+other', 'allow', null],
		cancel: ['other', 'allow', null],
		hold: ['other', 'allow', lateHold],
		decided: ['other', 'allow', null],
	},
};

describe('a change waiting for its verdict', () => {
	describe.each(Object.keys(starts) as Start[])('from %s', (start) => {
		it.each(Object.keys(table[start]) as EventType[])(
			'%s gives the listed pending change, verdict and event',
			(type) => {
				const step = nextBrnChange(starts[start], { type, request: closing });
				expect([pendingOf(step.pending), step.verdict, step.event]).toEqual(table[start][type]);
			},
		);
	});

	it('ignores a hold on a change that opens, asked or late', () => {
		const asked = nextBrnChange([], { type: 'asked', request: opening });
		const held = nextBrnChange(asked.pending, { type: 'hold', request: opening });
		expect(held.pending).toBe(asked.pending);
		expect(nextBrnChange(held.pending, { type: 'decided', request: opening }).verdict).toBe('allow');
		expect(nextBrnChange([], { type: 'hold', request: opening }).event).toBeNull();
	});

	it('keeps a change asked inside another apart from it', () => {
		const outer = nextBrnChange([], { type: 'asked', request: another });
		const inner = nextBrnChange(outer.pending, { type: 'asked', request: closing });
		const held = nextBrnChange(inner.pending, { type: 'hold', request: closing });
		const innerDecided = nextBrnChange(held.pending, { type: 'decided', request: closing });
		expect(innerDecided.verdict).toBe('hold');
		expect(nextBrnChange(innerDecided.pending, { type: 'decided', request: another })).toEqual({
			pending: [],
			verdict: 'allow',
			event: null,
		});
	});
});
