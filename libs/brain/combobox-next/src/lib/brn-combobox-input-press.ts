import type { BrnPopover } from '@spartan-ng/brain/popover-next';
import type { BrnComboboxStore } from './brn-combobox-store';

const BRN_COMBOBOX_INTERACTIVE =
	'button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),' +
	"input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";

export function brnComboboxInputAreaTarget(event: MouseEvent, area: HTMLElement, ignored: HTMLElement | null): boolean {
	const target = event.target instanceof Element ? event.target : null;
	if (target === null || !area.contains(target)) return false;
	if (target === area) return true;
	if (ignored !== null && ignored.contains(target)) return false;
	const interactive = target.closest(BRN_COMBOBOX_INTERACTIVE);
	return interactive === null || interactive === area || !area.contains(interactive);
}

export function brnComboboxInputAreaPressed(store: BrnComboboxStore, popover: BrnPopover, event: MouseEvent): void {
	const result = store.send({ type: 'input-area-pressed', cause: event });
	if (result.preventDefault) event.preventDefault();
	if (result.request.kind === 'open') popover.send({ type: 'owner-open', reason: result.request.reason }, event);
}
