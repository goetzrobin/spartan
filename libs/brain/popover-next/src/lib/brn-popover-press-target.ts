import { brnPathElements } from './overlay-tree/brn-overlay-press';

const INTERACTIVE =
	'button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),' +
	"input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";

const OPENER = '[aria-haspopup]';

export function brnPopupPressType(event: Event): 'popup-press' | 'popup-opener-press' {
	const path = brnPathElements(event);
	const opens = path.some((node) => node.matches(INTERACTIVE)) && path.some((node) => node.matches(OPENER));
	return opens ? 'popup-opener-press' : 'popup-press';
}
