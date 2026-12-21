import type { BrnComboboxItemRef } from './brn-combobox-runner';
import type { BrnComboboxStore } from './brn-combobox-store';
import type { BrnComboboxStepResult } from './model/brn-combobox-model';

const BRN_COMBOBOX_INTERACTIVE =
	'button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),' +
	"input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";

export function brnComboboxInputAreaTarget(event: MouseEvent, area: HTMLElement, ignored: HTMLElement | null): boolean {
	const target = event.target instanceof Element ? event.target : null;
	if (target === null || !area.contains(target)) return false;
	if (target === area) return true;
	if (ignored?.contains(target)) return false;
	const interactive = target.closest(BRN_COMBOBOX_INTERACTIVE);
	return interactive === null || interactive === area || !area.contains(interactive);
}

export function brnComboboxSendInputAreaPress(
	store: BrnComboboxStore,
	event: MouseEvent,
): BrnComboboxStepResult<BrnComboboxItemRef> {
	const result = store.send({ type: 'input-area-pressed', cause: event });
	if (result.preventDefault) event.preventDefault();
	return result;
}
