import type { BrnPopover } from '@spartan-ng/brain/popover-next';
import type { BrnComboboxStore } from './brn-combobox-store';
import type { BrnComboboxOpenReason } from './model/brn-combobox-model';

export function brnComboboxAskToOpen(
	popover: BrnPopover,
	store: BrnComboboxStore,
	reason: BrnComboboxOpenReason,
	cause: Event,
): void {
	const decision = popover.send({ type: 'owner-open', reason }, cause);
	switch (decision.kind) {
		case 'granted': {
			store.send({ type: 'open-granted' });
			return;
		}
		case 'refused': {
			store.send({ type: 'open-refused' });
			return;
		}
		case 'no-request': {
			return;
		}
	}
}
