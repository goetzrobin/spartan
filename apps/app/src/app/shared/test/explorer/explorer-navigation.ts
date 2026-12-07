import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight, lucideFlaskConical } from '@ng-icons/lucide';
import { createBrnHoverCardHandle } from '@spartan-ng/brain/hover-card-next';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';
import { HlmHoverCardImports } from '@spartan-ng/helm/hover-card-next';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import type { ExplorerComponent, ExplorerStory } from './explorer-manifest';
import { explorerStoryPath } from './explorer-selection';
import { explorerExpanded } from './explorer-state';
import { ExplorerStore } from './explorer-store';

interface StoryPreview {
	readonly component: ExplorerComponent;
	readonly story: ExplorerStory;
}

/** The story list: a filter, the new overlays, then every other component, each a collapsible list. */
@Component({
	selector: 'spartan-explorer-navigation',
	imports: [
		NgIcon,
		NgTemplateOutlet,
		RouterLink,
		HlmBadge,
		HlmSidebarImports,
		HlmCollapsibleImports,
		HlmHoverCardImports,
	],
	providers: [provideIcons({ lucideChevronRight, lucideFlaskConical })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'flex min-h-0 flex-col' },
	template: `
		<hlm-sidebar collapsible="none" class="h-full w-full min-w-0">
			<hlm-sidebar-header class="gap-2 border-b">
				<div class="flex items-center gap-2 px-1 pt-1">
					<ng-icon name="lucideFlaskConical" class="text-muted-foreground" />
					<span class="text-sm font-semibold">Test explorer</span>
					<span hlmBadge variant="secondary" class="ms-auto font-mono tabular-nums">{{ _storyCount }}</span>
				</div>
				<input
					hlmSidebarInput
					type="search"
					placeholder="Filter stories…"
					aria-label="Filter stories"
					data-explorer="filter"
					[value]="_store.state().filter"
					(input)="_filter($event)"
				/>
			</hlm-sidebar-header>
			<hlm-sidebar-content>
				@if (_store.nextComponents().length > 0) {
					<hlm-sidebar-group>
						<div hlmSidebarGroupLabel>New overlays</div>
						<ul hlmSidebarMenu>
							@for (component of _store.nextComponents(); track component.id) {
								<ng-container *ngTemplateOutlet="item; context: { $implicit: component }" />
							}
						</ul>
					</hlm-sidebar-group>
				}
				@if (_store.otherComponents().length > 0) {
					<hlm-sidebar-group>
						<div hlmSidebarGroupLabel>Components</div>
						<ul hlmSidebarMenu>
							@for (component of _store.otherComponents(); track component.id) {
								<ng-container *ngTemplateOutlet="item; context: { $implicit: component }" />
							}
						</ul>
					</hlm-sidebar-group>
				}
				@if (_store.filtered().length === 0) {
					<p class="text-muted-foreground px-4 py-6 text-center text-sm" data-explorer="no-match">
						No story matches “{{ _store.state().filter }}”.
					</p>
				}
			</hlm-sidebar-content>
		</hlm-sidebar>

		<ng-template #item let-component>
			<li hlmSidebarMenuItem [attr.data-component]="component.id">
				<hlm-collapsible [expanded]="_expanded(component)" (expandedChange)="_toggle(component)">
					<button hlmCollapsibleTrigger hlmSidebarMenuButton class="group/component">
						<ng-icon
							name="lucideChevronRight"
							class="text-muted-foreground transition-transform group-data-[state=open]/component:rotate-90 rtl:rotate-180 rtl:group-data-[state=open]/component:rotate-90"
						/>
						<span>{{ component.title }}</span>
					</button>
					<span hlmSidebarMenuBadge class="font-mono tabular-nums">{{ component.stories.length }}</span>
					<hlm-collapsible-content>
						<ul hlmSidebarMenuSub>
							@for (story of component.stories; track story.id) {
								<li hlmSidebarMenuSubItem>
									<a
										hlmSidebarMenuSubButton
										routerLink="/test"
										[queryParams]="{ story: _path(component, story) }"
										[isActive]="_store.story() === story"
										[attr.aria-current]="_store.story() === story ? 'page' : null"
										[attr.data-story]="_path(component, story)"
										hlmHoverCardTrigger
										[handle]="_previews"
										[payload]="{ component, story }"
										delay="700"
										(click)="_store.dispatch({ type: 'story-chosen' })"
									>
										<span>{{ story.name }}</span>
									</a>
								</li>
							}
						</ul>
					</hlm-collapsible-content>
				</hlm-collapsible>
			</li>
		</ng-template>

		<hlm-hover-card side="right" align="start" [sideOffset]="12" [handle]="_previews">
			<hlm-hover-card-content class="w-80" *hlmHoverCardPortal="let preview; handle: _previews">
				@if (preview.payload; as shown) {
					<div class="flex flex-col gap-2">
						<div class="flex items-baseline justify-between gap-2">
							<h4 class="text-sm font-semibold">{{ shown.story.name }}</h4>
							<span class="text-muted-foreground truncate font-mono text-[10px]">{{ shown.component.id }}</span>
						</div>
						@if (shown.story.description) {
							<p class="text-muted-foreground text-xs">{{ shown.story.description }}</p>
						}
						@if (shown.story.notes; as notes) {
							<p class="text-xs">
								<span class="font-medium">Try:</span>
								{{ notes.try }}
							</p>
						}
						<code class="bg-muted rounded px-1.5 py-0.5 font-mono text-[10px]">{{ shown.story.route }}</code>
					</div>
				}
			</hlm-hover-card-content>
		</hlm-hover-card>
	`,
})
export class ExplorerNavigation {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _previews = createBrnHoverCardHandle<StoryPreview>();
	protected readonly _storyCount = this._store.manifest.components.reduce((sum, c) => sum + c.stories.length, 0);
	protected readonly _path = explorerStoryPath;

	protected _expanded(component: ExplorerComponent): boolean {
		return explorerExpanded(
			this._store.state(),
			component.id,
			component.group,
			this._store.component()?.id === component.id,
		);
	}

	protected _toggle(component: ExplorerComponent): void {
		this._store.dispatch({ type: 'component-toggled', component: component.id });
	}

	protected _filter(event: Event): void {
		this._store.dispatch({ type: 'filter-changed', filter: (event.target as HTMLInputElement).value });
	}
}
