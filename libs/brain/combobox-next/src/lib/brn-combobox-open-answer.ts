import type { BrnPopover } from '@spartan-ng/brain/popover-next';
import type { BrnComboboxStore } from './brn-combobox-store';

export function brnComboboxHearAnswer(store: BrnComboboxStore, answer: ReturnType<BrnPopover['send']>): void {
	switch (answer.kind) {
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
