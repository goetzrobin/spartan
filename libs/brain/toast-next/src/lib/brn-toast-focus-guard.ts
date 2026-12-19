import { computed, Directive } from '@angular/core';
import { BRN_VISUALLY_HIDDEN } from '@spartan-ng/brain/core';
import { injectBrnToastProvider } from './brn-toast-provider';

@Directive({
	selector: '[brnToastFocusGuard],brn-toast-focus-guard',
	exportAs: 'brnToastFocusGuard',
	host: {
		'aria-hidden': 'true',
		'data-brn-toast-focus-guard': '',
		'[style]': '_style',
		'[attr.tabindex]': '_shown() ? 0 : null',
		'[hidden]': '!_shown()',
		'(focus)': '_focused($event)',
	},
})
export class BrnToastFocusGuard {
	protected readonly _provider = injectBrnToastProvider('BrnToastFocusGuard');
	protected readonly _style = BRN_VISUALLY_HIDDEN;

	protected readonly _shown = computed(() => !this._provider.empty() && this._provider.focusOrigin() !== null);

	protected _focused(event: FocusEvent): void {
		const viewport = this._provider.viewportElement();
		const fromViewport = viewport !== null && event.relatedTarget === viewport;
		this._provider.send({ type: 'guard-entered', from: fromViewport ? 'viewport' : 'elsewhere' });
	}
}
