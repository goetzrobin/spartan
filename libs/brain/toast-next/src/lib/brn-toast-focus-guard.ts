import { computed, Directive } from '@angular/core';
import { injectBrnToastProvider } from './brn-toast-provider';

@Directive({
	selector: '[brnToastFocusGuard],brn-toast-focus-guard',
	exportAs: 'brnToastFocusGuard',
	host: {
		'aria-hidden': 'true',
		'data-brn-toast-focus-guard': '',
		style:
			'position: fixed; top: 0; left: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0',
		'[attr.tabindex]': '_shown() ? 0 : null',
		'[hidden]': '!_shown()',
		'(focus)': '_focused($event)',
	},
})
export class BrnToastFocusGuard {
	protected readonly _provider = injectBrnToastProvider('BrnToastFocusGuard');

	protected readonly _shown = computed(() => !this._provider.empty() && this._provider.focusOrigin() !== null);

	protected _focused(event: FocusEvent): void {
		const viewport = this._provider.viewportElement();
		const fromViewport = viewport !== null && event.relatedTarget === viewport;
		this._provider.send({ type: 'guard-entered', from: fromViewport ? 'viewport' : 'elsewhere' });
	}
}
