import type { BrnChangeVerdict, BrnPopoverChangeDetails } from './brn-popover-api';
import type { BrnPopoverChange } from './model/brn-popover-model';

export function brnDecideChange(
	request: BrnPopoverChange,
	emit: (details: BrnPopoverChangeDetails) => void,
	holdAfterwards: () => void,
): BrnChangeVerdict {
	let verdict: BrnChangeVerdict | 'decided' = 'allow';
	emit({
		open: request.open,
		reason: request.reason,
		trigger: request.trigger,
		cancel: () => {
			if (verdict !== 'decided') verdict = 'cancel';
		},
		preventUnmountOnClose: () => {
			if (verdict === 'decided') holdAfterwards();
			else if (verdict === 'allow') verdict = 'hold';
		},
	});
	const decided = verdict;
	verdict = 'decided';
	return decided;
}
