import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
	lucideBell,
	lucideBookOpen,
	lucideExternalLink,
	lucideFlaskConical,
	lucideGithub,
	lucideHouse,
	lucideLayers,
	lucideSearch,
	lucideSettings,
} from '@ng-icons/lucide';
import { createBrnTooltipHandle } from '@spartan-ng/brain/tooltip-next';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';
import { ExplorerEventLog } from './explorer-event-log';
import { ExplorerStore } from './explorer-store';

const REPOSITORY = 'https://github.com/spartan-ng/spartan';

/** The icon rail on the left: overview, search, events, docs, settings and the account menu. */
@Component({
	selector: 'spartan-explorer-rail',
	imports: [
		NgIcon,
		HlmButton,
		HlmBadge,
		HlmSeparator,
		HlmAvatarImports,
		HlmTooltipImports,
		HlmPopoverImports,
		HlmDropdownMenuImports,
		ExplorerEventLog,
	],
	providers: [
		provideIcons({
			lucideBell,
			lucideBookOpen,
			lucideExternalLink,
			lucideFlaskConical,
			lucideGithub,
			lucideHouse,
			lucideLayers,
			lucideSearch,
			lucideSettings,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'bg-sidebar text-sidebar-foreground flex w-12 shrink-0 flex-col items-center gap-1 border-e py-2',
	},
	template: `
		<nav class="flex flex-col items-center gap-1" aria-label="Explorer">
			<button
				hlmBtn
				variant="ghost"
				size="icon"
				aria-label="Overview"
				data-rail="home"
				[attr.aria-current]="_store.selection().kind === 'home' ? 'page' : null"
				[class.bg-sidebar-accent]="_store.selection().kind === 'home'"
				hlmTooltipTrigger
				[handle]="_tips"
				payload="Overview"
				(click)="_store.home()"
			>
				<ng-icon name="lucideHouse" />
			</button>

			<button
				hlmBtn
				variant="ghost"
				size="icon"
				aria-label="Search stories"
				aria-keyshortcuts="Control+K Meta+K"
				data-rail="search"
				hlmTooltipTrigger
				[handle]="_tips"
				payload="Search stories (⌘K)"
				(click)="_store.dispatch({ type: 'palette-open-changed', open: true })"
			>
				<ng-icon name="lucideSearch" />
			</button>

			<ng-container hlmPopover side="right" align="start" [sideOffset]="8">
				<!-- A tooltip trigger and a popover trigger on one element would be one BrnPopoverTrigger. -->
				<span class="inline-flex" hlmTooltipTrigger [handle]="_tips" payload="Events">
					<button
						hlmBtn
						variant="ghost"
						size="icon"
						class="relative"
						aria-label="Events"
						data-rail="events"
						hlmPopoverTrigger
					>
						<ng-icon name="lucideBell" />
						@if (_store.changes().length > 0) {
							<span
								hlmBadge
								class="absolute -end-1 -top-1 h-4 min-w-4 px-1 font-mono text-[10px] tabular-nums"
								aria-hidden="true"
							>
								{{ _store.changes().length }}
							</span>
						}
					</button>
				</span>
				<hlm-popover-content class="w-80 gap-2 p-2" *hlmPopoverPortal="let ctx">
					<div class="flex items-center justify-between gap-2 px-1">
						<h3 hlmPopoverTitle class="text-sm">Latest overlay events</h3>
						<button
							hlmBtn
							variant="ghost"
							size="sm"
							class="h-6 px-2 text-xs"
							[disabled]="_store.state().log.length === 0"
							(click)="_store.dispatch({ type: 'log-cleared' })"
						>
							Clear
						</button>
					</div>
					<spartan-explorer-event-log [entries]="_store.changes()" [limit]="8" />
				</hlm-popover-content>
			</ng-container>

			@if (_docs(); as docs) {
				<a
					hlmBtn
					variant="ghost"
					size="icon"
					aria-label="Docs"
					data-rail="docs"
					target="_blank"
					rel="noopener"
					[href]="docs"
					hlmTooltipTrigger
					[handle]="_tips"
					[payload]="'Docs: ' + docs"
				>
					<ng-icon name="lucideBookOpen" />
				</a>
			} @else {
				<button
					hlmBtn
					variant="ghost"
					size="icon"
					aria-label="Docs"
					data-rail="docs"
					aria-disabled="true"
					class="opacity-50"
					hlmTooltipTrigger
					[handle]="_tips"
					[payload]="_store.component() ? 'No docs page for this component' : 'Pick a story for its docs'"
				>
					<ng-icon name="lucideBookOpen" />
				</button>
			}
		</nav>

		<div class="flex-1"></div>

		<ng-container hlmDropdownMenu side="right" align="end" [sideOffset]="8">
			<button
				hlmBtn
				variant="ghost"
				size="icon"
				aria-label="Settings"
				data-rail="settings"
				hlmDropdownMenuTrigger
				hlmTooltipTrigger
				[handle]="_tips"
				payload="Settings"
			>
				<ng-icon name="lucideSettings" />
			</button>
			<hlm-dropdown-menu-content class="w-56" *hlmDropdownMenuPortal>
				<hlm-dropdown-menu-group>
					<hlm-dropdown-menu-label>Explorer</hlm-dropdown-menu-label>
					<button
						hlmDropdownMenuCheckboxItem
						data-setting="dark"
						[checked]="_store.chromeDark()"
						(checkedChange)="_store.setDarkMode($event)"
					>
						Dark mode
						<hlm-dropdown-menu-checkbox-item-indicator />
					</button>
					<button
						hlmDropdownMenuCheckboxItem
						data-setting="rtl"
						[checked]="_store.state().chromeDirection === 'rtl'"
						(checkedChange)="_store.dispatch({ type: 'chrome-direction-selected', direction: $event ? 'rtl' : 'ltr' })"
					>
						Right to left
						<hlm-dropdown-menu-checkbox-item-indicator />
					</button>
					<button
						hlmDropdownMenuCheckboxItem
						data-setting="reduced-motion"
						[checked]="_store.state().reducedMotion"
						(checkedChange)="_store.dispatch({ type: 'reduced-motion-changed', reduced: $event })"
					>
						Reduce motion
						<hlm-dropdown-menu-checkbox-item-indicator />
					</button>
				</hlm-dropdown-menu-group>
			</hlm-dropdown-menu-content>
		</ng-container>

		<hlm-separator class="my-1 w-6" />

		<ng-container hlmDropdownMenu side="right" align="end" [sideOffset]="8">
			<button
				class="focus-visible:ring-ring/50 rounded-full outline-none focus-visible:ring-[3px]"
				aria-label="Links"
				data-rail="account"
				hlmDropdownMenuTrigger
				hlmTooltipTrigger
				[handle]="_tips"
				payload="Links"
			>
				<hlm-avatar class="size-8">
					<img hlmAvatarImage src="/assets/spartan.svg" alt="" />
					<span hlmAvatarFallback class="text-xs">SP</span>
				</hlm-avatar>
			</button>
			<hlm-dropdown-menu-content class="w-60" *hlmDropdownMenuPortal>
				<hlm-dropdown-menu-label>spartan/ui</hlm-dropdown-menu-label>
				<a hlmDropdownMenuItem [href]="_repository" target="_blank" rel="noopener">
					<ng-icon name="lucideGithub" />
					Repository
					<ng-icon name="lucideExternalLink" class="ms-auto opacity-60" />
				</a>
				<a hlmDropdownMenuItem [href]="_stories" target="_blank" rel="noopener">
					<ng-icon name="lucideLayers" />
					Stories (apps/ui-stories)
					<ng-icon name="lucideExternalLink" class="ms-auto opacity-60" />
				</a>
				<a hlmDropdownMenuItem [href]="_parity" target="_blank" rel="noopener">
					<ng-icon name="lucideFlaskConical" />
					Parity map
					<ng-icon name="lucideExternalLink" class="ms-auto opacity-60" />
				</a>
				<hlm-dropdown-menu-separator />
				<a hlmDropdownMenuItem href="/">
					<ng-icon name="lucideBookOpen" />
					Documentation
				</a>
			</hlm-dropdown-menu-content>
		</ng-container>

		<ng-container hlmTooltip side="right" [handle]="_tips">
			<hlm-tooltip-content *hlmTooltipPortal="let tip; handle: _tips">{{ tip.payload }}</hlm-tooltip-content>
		</ng-container>
	`,
})
export class ExplorerRail {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _tips = createBrnTooltipHandle<string>();
	protected readonly _docs = computed(() => this._store.component()?.docs ?? null);
	protected readonly _repository = REPOSITORY;
	protected readonly _stories = `${REPOSITORY}/tree/main/apps/ui-stories/stories`;
	protected readonly _parity = `${REPOSITORY}/blob/main/PARITY.md`;
}
