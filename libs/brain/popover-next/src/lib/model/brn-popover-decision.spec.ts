import { brnDefaultContext } from './brn-popover-context';
import {
	type BrnPropagation,
	type BrnRequestAnswer,
	brnEscapeDecision,
	brnPopoverDecision,
} from './brn-popover-decision';
import type { BrnPopoverStep } from './brn-popover-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

const context = brnDefaultContext(false);
const escape: BrnPopoverStep = nextBrnPopoverState(
	initialBrnPopoverState(true, context),
	{ type: 'escape-key' },
	context,
);

const ANSWERS: readonly { answer: BrnRequestAnswer; dismissed: boolean; propagation: BrnPropagation }[] = [
	{ answer: { kind: 'allowed', exit: 'unmount', propagation: 'stopped' }, dismissed: true, propagation: 'stopped' },
	{ answer: { kind: 'allowed', exit: 'hold', propagation: 'allowed' }, dismissed: true, propagation: 'allowed' },
	{ answer: { kind: 'refused', propagation: 'stopped' }, dismissed: false, propagation: 'stopped' },
	{ answer: { kind: 'refused', propagation: 'allowed' }, dismissed: false, propagation: 'allowed' },
];

describe('brnEscapeDecision', () => {
	it('asks to close on Escape', () => {
		expect(escape.request).toEqual(expect.objectContaining({ open: false, reason: 'escape-key' }));
	});

	it.each(ANSWERS)(
		'an Escape answered $answer.kind with propagation $answer.propagation dismisses: $dismissed',
		({ answer, dismissed, propagation }) => {
			expect(brnEscapeDecision(brnPopoverDecision(escape, () => answer))).toEqual({ dismissed, propagation });
		},
	);

	it('lets an Escape that asked nothing propagate', () => {
		const ignored = nextBrnPopoverState(initialBrnPopoverState(false, context), { type: 'escape-key' }, context);
		expect(ignored.request).toBeNull();
		expect(brnEscapeDecision(brnPopoverDecision(ignored, () => ({ kind: 'refused', propagation: 'stopped' })))).toEqual(
			{ dismissed: false, propagation: 'allowed' },
		);
	});
});
