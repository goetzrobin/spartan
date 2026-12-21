import { brnProgram } from '@spartan-ng/brain/core';
import { brnActiveFocus, brnFocusGone } from './brn-popover-active-focus';
import { brnTabbables } from './brn-popover-tabbables';
import {
	BRN_NO_FOCUS_MEMORY,
	type BrnFocusMemory,
	type BrnFocusMemoryEvent,
	nextBrnFocusMemory,
} from './model/brn-popover-focus-memory';
import type { BrnFocusRecovery } from './model/brn-popover-model';

export function brnKeepFocusInside(
	popup: HTMLElement,
	isOpen: () => boolean,
	holdsFocus: () => boolean,
	recovery: () => BrnFocusRecovery,
	focusLost: (lastTabbable: HTMLElement | null) => void,
): () => void {
	const document = popup.ownerDocument;
	let holding = false;
	const memory = brnProgram<BrnFocusMemory<HTMLElement>, BrnFocusMemoryEvent<HTMLElement>, never, null>({
		initial: BRN_NO_FOCUS_MEMORY,
		update: nextBrnFocusMemory,
		run: () => undefined,
	});
	let waiting = false;
	const track = () => {
		let active = document.activeElement;
		holding = popup.contains(active);
		while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
		if (!holding || !(active instanceof HTMLElement)) return;
		memory.send({ type: 'focused-inside', element: active, tabbable: brnTabbables(popup).includes(active) });
	};
	const recover = () => {
		if (!holding || !isOpen() || !brnFocusGone(brnActiveFocus(document, popup))) return;
		switch (recovery()) {
			case 'popup': {
				popup.focus({ preventScroll: true });
				break;
			}
			case 'tabbable': {
				break;
			}
		}
		focusLost(memory.state().lastTabbable);
	};
	const pressEnded = () => {
		stopWaiting();
		setTimeout(() => {
			if (!popup.isConnected || !isOpen() || !holdsFocus() || !brnFocusGone(brnActiveFocus(document, popup))) return;
			const last = memory.state().last;
			(last?.isConnected ? last : popup).focus({ preventScroll: true });
		});
	};
	const stopWaiting = () => {
		waiting = false;
		document.removeEventListener('pointerup', pressEnded, true);
		document.removeEventListener('pointercancel', pressEnded, true);
	};
	const focusLeft = (event: FocusEvent) => {
		if (waiting || event.relatedTarget !== null) return;
		waiting = true;
		document.addEventListener('pointerup', pressEnded, true);
		document.addEventListener('pointercancel', pressEnded, true);
	};
	const observer = new MutationObserver(recover);
	observer.observe(popup, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['style', 'class', 'hidden'],
	});
	popup.addEventListener('focusin', track);
	popup.addEventListener('focusout', focusLeft);
	document.addEventListener('focusin', track);
	return () => {
		observer.disconnect();
		popup.removeEventListener('focusin', track);
		popup.removeEventListener('focusout', focusLeft);
		document.removeEventListener('focusin', track);
		stopWaiting();
	};
}
