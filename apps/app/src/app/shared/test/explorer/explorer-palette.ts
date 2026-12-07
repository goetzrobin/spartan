import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFlaskConical, lucideHouse } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmCommandImports } from '@spartan-ng/helm/command';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { explorerStoryPath, explorerTextMatches } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

/** The command palette: a command list in a dialog that jumps to any story. ⌘K or Ctrl+K opens it. */
@Component({
	selector: 'spartan-explorer-palette',
	imports: [NgIcon, HlmBadge, HlmCommandImports, HlmDialogImports],
	providers: [provideIcons({ lucideFlaskConical, lucideHouse })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container
			hlmDialog
			[open]="_store.state().palette"
			(openChange)="_store.dispatch({ type: 'palette-open-changed', open: $event })"
		>
			<hlm-dialog-content
				class="top-[15%] max-w-[calc(100%-2rem)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg"
				data-explorer="palette"
				[showCloseButton]="false"
				*hlmDialogPortal
			>
				<h2 hlmDialogTitle class="sr-only">Search stories</h2>
				<p hlmDialogDescription class="sr-only">Type to find a story, then press Enter to open it.</p>
				<hlm-command class="rounded-none border-0" [filter]="_matches">
					<hlm-command-input placeholder="Search stories…" />
					<hlm-command-list class="max-h-[min(60vh,28rem)]">
						<div *hlmCommandEmptyState hlmCommandEmpty>No story found.</div>
						<hlm-command-group>
							<hlm-command-group-label>Explorer</hlm-command-group-label>
							<button hlm-command-item value="overview home" (selected)="_store.home()">
								<ng-icon name="lucideHouse" />
								Overview
							</button>
						</hlm-command-group>
						@for (component of _store.manifest.components; track component.id) {
							<hlm-command-group>
								<hlm-command-group-label>{{ component.title }}</hlm-command-group-label>
								@for (story of component.stories; track story.id) {
									<button
										hlm-command-item
										[value]="_path(component, story) + ' ' + component.title + ' ' + story.name"
										[attr.data-story]="_path(component, story)"
										(selected)="_store.choose(component, story)"
									>
										<ng-icon name="lucideFlaskConical" class="text-muted-foreground" />
										<span class="truncate">{{ story.name }}</span>
										@if (component.group === 'next') {
											<span hlmBadge variant="outline" class="ms-auto h-4 px-1.5 text-[10px]">next</span>
										}
									</button>
								}
							</hlm-command-group>
						}
					</hlm-command-list>
				</hlm-command>
			</hlm-dialog-content>
		</ng-container>
	`,
})
export class ExplorerPalette {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _path = explorerStoryPath;
	protected readonly _matches = explorerTextMatches;
}
