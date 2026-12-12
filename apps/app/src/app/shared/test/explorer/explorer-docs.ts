import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { HlmSpinner } from '@spartan-ng/helm/spinner';

/** The component's docs page from this app, in a same-origin iframe inside the explorer. */
@Component({
	selector: 'spartan-explorer-docs',
	imports: [HlmSpinner],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'relative block' },
	template: `
		<iframe
			class="bg-background h-full w-full border-0"
			data-explorer="docs"
			[title]="title()"
			[src]="_src()"
			(load)="_loaded.set(true)"
		></iframe>
		@if (!_loaded()) {
			<div
				class="bg-background/40 text-muted-foreground absolute inset-0 flex items-center justify-center backdrop-blur-sm"
				role="status"
				data-explorer="docs-loading"
			>
				<hlm-spinner class="text-[length:--spacing(8)]" />
				<span class="sr-only">Loading the docs…</span>
			</div>
		}
	`,
})
export class ExplorerDocs {
	private readonly _sanitizer = inject(DomSanitizer);

	/** The docs page's path in this app, such as `/components/accordion`. */
	public readonly src = input.required<string>();
	public readonly title = input.required<string>();

	protected readonly _src = computed(() => this._sanitizer.bypassSecurityTrustResourceUrl(this.src()));
	/** Whether the iframe has loaded the current page; false again each time `src` changes. */
	protected readonly _loaded = linkedSignal({ source: this.src, computation: () => false });
}
