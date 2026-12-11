import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import type { ExplorerComponent, ExplorerGroup } from './explorer-manifest';
import { ExplorerOverviewParity } from './explorer-overview-parity';
import { explorerStoryPath } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

/**
 * The home view: parity done/total for each `-next` component, and a way into the 1.x components from
 * upstream spartan: those not rebuilt yet, and those the `-next` ones replace. The parity cards and their data load once the
 * shell is idle.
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
				<p class="text-muted-foreground max-w-prose text-sm" data-explorer="origin">
					The rebuilt primitives are this fork's
					<code class="font-mono">-next</code>
					libraries. Every 1.x component comes from upstream spartan as it is; some have a
					<code class="font-mono">-next</code>
					replacement and the rest are not rebuilt yet.
				</p>
			</header>

			@defer (on idle) {
				<spartan-explorer-overview-parity />
			} @placeholder {
				<section class="flex flex-col gap-3" aria-busy="true">
					<h3 class="text-sm font-medium">Rebuilt primitives</h3>
					<div class="bg-muted/40 h-32 rounded-xl border"></div>
				</section>
			}

			@for (section of _sections; track section.title) {
				<section class="flex flex-col gap-3">
					<h3 class="text-sm font-medium">{{ section.title }}</h3>
					<ul class="flex flex-wrap gap-1.5">
						@for (component of section.components; track component.id) {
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
			}
		</div>
	`,
})
export class ExplorerOverview {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _path = explorerStoryPath;
	protected readonly _sections = [
		{ title: '1.x from spartan, not rebuilt yet', components: this._byGroup('other') },
		{ title: '1.x, replaced by a rebuilt primitive', components: this._byGroup('legacy') },
	];

	private _byGroup(group: ExplorerGroup): readonly ExplorerComponent[] {
		return this._store.manifest.components.filter((component) => component.group === group);
	}
}
