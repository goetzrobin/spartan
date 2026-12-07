import { DOCUMENT } from '@angular/common';
import { inject, type Provider } from '@angular/core';
import {
	type BrnPopoverObserver,
	type BrnPopoverTransition,
	provideBrnPopoverObserver,
} from '@spartan-ng/brain/popover-next';
import { EXPLORER_EMBED_FLAG, EXPLORER_TRANSITION_MESSAGE } from './explorer-selection';
import type { ExplorerChange, ExplorerTransition } from './explorer-state';

/**
 * Reports every popover transition of a test page to the test explorer around it. It observes
 * only in the explorer's preview, a frame whose URL carries `?explorer`; anywhere else the
 * observer is null and the popovers run as they would without it.
 *
 * Provided with the application, not on `SpartanTestShell`: overlays opened from code, such as
 * a dialog from `HlmDialogService`, are created from the root injector and would not see a
 * provider on the shell.
 */
export function provideExplorerReporter(): Provider {
	return provideBrnPopoverObserver(explorerObserver);
}

function explorerObserver(): BrnPopoverObserver | null {
	const view = inject(DOCUMENT).defaultView;
	if (view === null || view.parent === view) return null;
	if (!new URLSearchParams(view.location.search).has(EXPLORER_EMBED_FLAG)) return null;
	const parent = view.parent;
	const origin = view.location.origin;
	return (transition) => {
		const message: ExplorerTransition = {
			popover: describePopover(transition.popover),
			event: transition.event,
			from: transition.from,
			to: transition.to,
			requested: explorerChange(transition.requested),
			change: explorerChange(transition.change),
		};
		parent.postMessage({ type: EXPLORER_TRANSITION_MESSAGE, transition: message }, origin);
	};
}

function explorerChange(change: BrnPopoverTransition['change']): ExplorerChange | null {
	return change === null ? null : { open: change.open, reason: change.reason };
}

function describePopover(element: HTMLElement): string {
	const name = element.getAttribute('data-slot') ?? element.localName;
	return element.id === '' ? name : `${name}#${element.id}`;
}
