import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { ExplorerFrame } from './explorer-frame';
import { EXPLORER_VIEWPORT_WIDTHS } from './explorer-state';
import { ExplorerStore } from './explorer-store';

/**
 * The story page, in a same-origin iframe at the width the viewport control picks. The page is the
 * one the Playwright suite runs against, unchanged, so its overlays measure their own viewport.
 */
@Component({
	selector: 'spartan-explorer-preview',
	imports: [ExplorerFrame, HlmSpinner],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'bg-muted/40 relative block overflow-auto' },
	template: `
		@if (_src(); as src) {
			<div class="flex h-full min-h-0 justify-center" [class.p-3]="_width() !== null">
				<iframe
					spartanExplorerFrame
					title="Story preview"
					data-explorer="preview"
					class="bg-background h-full shrink-0 border-0"
					[class.rounded-lg]="_width() !== null"
					[class.shadow-sm]="_width() !== null"
					[class.ring-1]="_width() !== null"
					[class.ring-border]="_width() !== null"
					[style.width]="_width() === null ? '100%' : _width() + 'px'"
					[src]="src"
					[load]="_load()"
					[dark]="_store.previewDark()"
					[direction]="_store.state().previewDirection"
					[reducedMotion]="_store.state().reducedMotion"
					(frameEvent)="_store.dispatch($event)"
				></iframe>
			</div>
			@if (_store.state().preview.kind !== 'ready') {
				<div
					class="text-muted-foreground pointer-events-none absolute inset-x-0 top-3 flex justify-center"
					data-explorer="preview-loading"
				>
					<span class="bg-background/90 flex items-center gap-2 rounded-full border px-3 py-1 text-xs shadow-sm">
						<hlm-spinner class="size-3" />
						Loading the story…
					</span>
				</div>
			}
		}
	`,
})
export class ExplorerPreview {
	private readonly _sanitizer = inject(DomSanitizer);
	protected readonly _store = inject(ExplorerStore);

	protected readonly _src = computed(() => {
		const src = this._store.previewSrc();
		return src === null ? null : this._sanitizer.bypassSecurityTrustResourceUrl(src);
	});
	protected readonly _width = computed(() => EXPLORER_VIEWPORT_WIDTHS[this._store.state().viewport]);
	protected readonly _load = computed(() => {
		const preview = this._store.state().preview;
		return preview.kind === 'none' ? 0 : preview.load;
	});
}
