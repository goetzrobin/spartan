import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import { ExplorerOverviewParity } from './explorer-overview-parity';
import { explorerStoryPath } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

/**
 * The home view: parity done/total for each `-next` component, and a way into every component. The
 * parity cards and their data load once the shell is idle.
 */
@Component({
	selector: 'spartan-explorer-overview',
	imports: [RouterLink, HlmBadge, HlmKbdImports, ExplorerOverviewParity],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'block' },
	template: `
		<div class="mx-auto flex max-w-5xl flex-col gap-8 p-4 sm:p-8" data-explorer="overview">
			<header class="flex flex-col gap-2">
				<h2 class="text-2xl font-semibold tracking-tight">Test explorer</h2>
				<p class="text-muted-foreground max-w-prose text-sm">
					Every page under
					<code class="font-mono">/test</code>
					, generated from the stories in
					<code class="font-mono">apps/ui-stories</code>
					. The Playwright suite runs against the same pages. Pick a story from the list, or press
					<kbd hlmKbdGroup>
						<kbd hlmKbd>⌘</kbd>
						<kbd hlmKbd>K</kbd>
					</kbd>
					to search.
				</p>
			</header>

			@defer (on idle) {
				<spartan-explorer-overview-parity />
			} @placeholder {
				<section class="flex flex-col gap-3" aria-busy="true">
					<h3 class="text-sm font-medium">New overlays</h3>
					<div class="bg-muted/40 h-32 rounded-xl border"></div>
				</section>
			}

			<section class="flex flex-col gap-3">
				<h3 class="text-sm font-medium">Every other component</h3>
				<ul class="flex flex-wrap gap-1.5">
					@for (component of _others; track component.id) {
						<li>
							<a
								hlmBadge
								variant="outline"
								class="hover:bg-muted gap-1.5 py-1"
								routerLink="/test"
								[queryParams]="{ story: _path(component, component.stories[0]) }"
							>
								{{ component.title }}
								<span class="text-muted-foreground font-mono tabular-nums">{{ component.stories.length }}</span>
							</a>
						</li>
					}
				</ul>
			</section>
		</div>
	`,
})
export class ExplorerOverview {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _path = explorerStoryPath;
	protected readonly _others = this._store.manifest.components.filter((component) => component.group === 'other');
}
