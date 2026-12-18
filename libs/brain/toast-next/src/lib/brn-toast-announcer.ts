import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { injectBrnToastProvider } from './brn-toast-provider';

@Component({
	selector: 'brn-toast-announcer',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		style:
			'position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap',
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
	protected readonly _urgent = computed(() =>
		this._provider.toasts().filter((toast) => toast.phase !== 'ending' && toast.content.priority === 'high'),
	);
}
