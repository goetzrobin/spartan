import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import {
	type BrnToastAddOptions,
	BrnToastAnnouncer,
	BrnToastPortal,
	type BrnToastPromiseOptions,
	BrnToastProvider,
	type BrnToastUpdateOptions,
} from '@spartan-ng/brain/toast-next';
import {
	HlmToastAction,
	HlmToastClose,
	HlmToastContent,
	HlmToastDescription,
	HlmToastRoot,
	HlmToastTitle,
	HlmToastViewport,
} from './hlm-toast-parts';

export interface HlmToastData {
	readonly action?: { readonly label: string; readonly onClick: () => void };
}

@Component({
	selector: 'hlm-toaster',
	exportAs: 'hlmToaster',
	imports: [
		BrnToastAnnouncer,
		BrnToastPortal,
		NgIcon,
		HlmToastViewport,
		HlmToastRoot,
		HlmToastContent,
		HlmToastTitle,
		HlmToastDescription,
		HlmToastAction,
		HlmToastClose,
	],
	providers: [provideIcons({ lucideX })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnToastProvider, inputs: ['timeout', 'limit', 'toastManager'] }],
	template: `
		<brn-toast-announcer />
		<div hlmToastViewport *brnToastPortal>
			@for (toast of _provider.toasts(); track toast.id) {
				<div hlmToastRoot [toast]="toast">
					<div hlmToastContent>
						@if (toast.content.title !== null) {
							<h2 hlmToastTitle>{{ toast.content.title }}</h2>
						}
						@if (toast.content.description !== null) {
							<p hlmToastDescription>{{ toast.content.description }}</p>
						}
						@if (toast.content.data?.action; as action) {
							<button hlmToastAction (click)="action.onClick()">{{ action.label }}</button>
						}
					</div>
					<button hlmToastClose aria-label="Close"><ng-icon name="lucideX" /></button>
				</div>
			}
		</div>
	`,
})
export class HlmToaster {
	protected readonly _provider = inject<BrnToastProvider<HlmToastData>>(BrnToastProvider);

	public readonly add = (options: BrnToastAddOptions<HlmToastData>): string => this._provider.add(options);

	public readonly close = (id?: string): void => {
		this._provider.close(id);
	};

	public readonly update = (id: string, options: BrnToastUpdateOptions<HlmToastData>): void => {
		this._provider.update(id, options);
	};

	public readonly promise = <Value>(
		promise: Promise<Value>,
		options: BrnToastPromiseOptions<Value, HlmToastData>,
	): Promise<Value> => this._provider.promise(promise, options);
}
