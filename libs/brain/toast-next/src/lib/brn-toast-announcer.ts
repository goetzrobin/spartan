import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { BRN_VISUALLY_HIDDEN } from '@spartan-ng/brain/core';
import { injectBrnToastProvider } from './brn-toast-provider';

@Component({
	selector: 'brn-toast-announcer',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style]': '_style',
	},
	template: `
		@if (!_provider.focused()) {
			@for (toast of _urgent(); track toast.id) {
				<div role="alert" aria-atomic="true">
					<div>{{ toast.content.title }}</div>
					<div>{{ toast.content.description }}</div>
				</div>
			}
		}
	`,
})
export class BrnToastAnnouncer {
	protected readonly _provider = injectBrnToastProvider('BrnToastAnnouncer');
	protected readonly _style = BRN_VISUALLY_HIDDEN;
	protected readonly _urgent = computed(() =>
		this._provider.toasts().filter((toast) => toast.phase !== 'ending' && toast.content.priority === 'high'),
	);
}
