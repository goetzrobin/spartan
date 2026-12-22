import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight, lucideFlaskConical } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import type { ExplorerComponent } from './explorer-manifest';
import { explorerStoryPath } from './explorer-selection';
import { explorerExpanded } from './explorer-state';
import { ExplorerStore } from './explorer-store';

/**
 * The story list: a filter, then three groups of components (the rebuilt `-next` primitives, the 1.x
 * libraries not rebuilt yet, and the 1.x libraries the `-next` primitives replace), each component a
 * collapsible list of its stories.
 */
@Component({
	selector: 'spartan-explorer-navigation',
	imports: [NgIcon, NgTemplateOutlet, RouterLink, HlmBadge, HlmSidebarImports],
	providers: [provideIcons({ lucideChevronRight, lucideFlaskConical })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'flex min-h-0 flex-col' },
	template: `
		<hlm-sidebar collapsible="none" class="h-full w-full min-w-0">
			<hlm-sidebar-header class="gap-2 border-b">
				<div class="flex items-center gap-2 px-1 pt-1">
					<ng-icon name="lucideFlaskConical" class="text-muted-foreground" />
					<span class="text-sm font-semibold">Test explorer</span>
					<span hlmBadge variant="secondary" class="ms-auto font-mono tabular-nums" data-explorer-count>
						{{ _storyCount }}
					</span>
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
					<hlm-sidebar-group data-explorer="next">
						<div hlmSidebarGroupLabel>Rebuilt (-next)</div>
						<ul hlmSidebarMenu>
							@for (component of _store.nextComponents(); track component.id) {
								<ng-container *ngTemplateOutlet="item; context: { $implicit: component }" />
							}
						</ul>
					</hlm-sidebar-group>
				}
				@if (_store.upstreamComponents().length > 0) {
					<hlm-sidebar-group data-explorer="upstream">
						<div hlmSidebarGroupLabel>1.x from spartan, not rebuilt yet</div>
						<ul hlmSidebarMenu>
							@for (component of _store.upstreamComponents(); track component.id) {
								<ng-container *ngTemplateOutlet="item; context: { $implicit: component }" />
							}
						</ul>
					</hlm-sidebar-group>
				}
				@if (_store.legacyComponents().length > 0) {
					<hlm-sidebar-group data-explorer="legacy">
						<div hlmSidebarGroupLabel>1.x, replaced by -next</div>
						<ul hlmSidebarMenu>
							@for (component of _store.legacyComponents(); track component.id) {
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
			@let expanded = _expanded(component);
			<li hlmSidebarMenuItem [attr.data-component]="component.id">
				<!--
					A plain disclosure, not hlm-collapsible: each collapsible measures its content with a forced
					layout on init, which for every component took seconds on a slow machine. A closed
					component's stories are not rendered at all.
				-->
				<button
					hlmSidebarMenuButton
					class="group/component"
					[attr.aria-expanded]="expanded"
					[attr.aria-controls]="'stories-' + component.id"
					[attr.data-state]="expanded ? 'open' : 'closed'"
					(click)="_toggle(component)"
				>
					<ng-icon
						name="lucideChevronRight"
						class="text-muted-foreground transition-transform group-data-[state=open]/component:rotate-90 rtl:rotate-180 rtl:group-data-[state=open]/component:rotate-90"
					/>
					<span>{{ component.title }}</span>
				</button>
				<span hlmSidebarMenuBadge class="font-mono tabular-nums" data-explorer-count>
					{{ component.stories.length }}
				</span>
				@if (expanded) {
					<ul hlmSidebarMenuSub [id]="'stories-' + component.id">
						@for (story of component.stories; track story.id) {
							<li hlmSidebarMenuSubItem>
								<a
									hlmSidebarMenuSubButton
									routerLink="/test"
									[queryParams]="{ story: _path(component, story) }"
									[isActive]="_store.story() === story"
									[attr.aria-current]="_store.story() === story ? 'page' : null"
									[attr.data-story]="_path(component, story)"
									(click)="_store.dispatch({ type: 'story-chosen' })"
								>
									<span>{{ story.name }}</span>
								</a>
							</li>
						}
					</ul>
				}
			</li>
		</ng-template>
	`,
})
export class ExplorerNavigation {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _storyCount = this._store.manifest.components.reduce((sum, c) => sum + c.stories.length, 0);
	protected readonly _path = explorerStoryPath;

	protected _expanded(component: ExplorerComponent): boolean {
		return explorerExpanded(this._store.state(), component.id);
	}

	protected _toggle(component: ExplorerComponent): void {
		this._store.dispatch({ type: 'component-toggled', component: component.id });
	}

	protected _filter(event: Event): void {
		this._store.dispatch({ type: 'filter-changed', filter: (event.target as HTMLInputElement).value });
	}
}
