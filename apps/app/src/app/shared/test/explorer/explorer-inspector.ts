import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLaptop, lucideMaximize, lucideSmartphone, lucideTablet, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { HlmSwitchImports } from '@spartan-ng/helm/switch-next';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group-next';
import { ExplorerEventLog } from './explorer-event-log';
import type { ExplorerArg } from './explorer-manifest';
import type { ExplorerLogScope, ExplorerPreviewTheme, ExplorerViewport } from './explorer-state';
import { ExplorerStore } from './explorer-store';

const VIEWPORTS: readonly ExplorerViewport[] = ['mobile', 'tablet', 'desktop', 'full'];
const THEMES: readonly ExplorerPreviewTheme[] = ['app', 'light', 'dark'];
const SCOPES: readonly ExplorerLogScope[] = ['changes', 'all'];

/** The right panel: the story's note, the preview controls, its args and the live event log. */
@Component({
	selector: 'spartan-explorer-inspector',
	imports: [
		NgIcon,
		HlmButton,
		HlmInput,
		HlmLabel,
		HlmSidebarImports,
		HlmSwitchImports,
		HlmToggleGroupImports,
		ExplorerEventLog,
	],
	providers: [provideIcons({ lucideLaptop, lucideMaximize, lucideSmartphone, lucideTablet, lucideTrash2 })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'flex min-h-0 flex-col' },
	template: `
		<hlm-sidebar collapsible="none" class="h-full w-full min-w-0">
			<hlm-sidebar-content class="gap-0">
				@if (_store.story(); as story) {
					@let details = _store.details();
					<hlm-sidebar-group class="border-b">
						<div hlmSidebarGroupLabel>What to try</div>
						<div class="flex flex-col gap-2 px-2 pb-1 text-sm" data-explorer="try">
							@if (details.notes; as notes) {
								<p>{{ notes.try }}</p>
								<p class="text-muted-foreground text-xs">{{ notes.expect }}</p>
							} @else {
								<p class="text-muted-foreground">{{ details.description ?? 'No notes for this story yet.' }}</p>
							}
						</div>
					</hlm-sidebar-group>

					<hlm-sidebar-group class="gap-3 border-b">
						<div hlmSidebarGroupLabel>Controls</div>
						<div class="flex flex-col gap-1.5 px-2">
							<span hlmLabel [nativeLabel]="false" class="text-muted-foreground text-xs">Viewport</span>
							<hlm-toggle-group
								variant="outline"
								size="sm"
								class="w-full"
								aria-label="Viewport"
								data-explorer="viewport"
								[nullable]="false"
								[value]="[_store.state().viewport]"
								(valueChange)="_viewport($event)"
							>
								<button hlmToggleGroupItem class="flex-1" value="mobile" aria-label="Mobile, 375px">
									<ng-icon name="lucideSmartphone" />
								</button>
								<button hlmToggleGroupItem class="flex-1" value="tablet" aria-label="Tablet, 768px">
									<ng-icon name="lucideTablet" />
								</button>
								<button hlmToggleGroupItem class="flex-1" value="desktop" aria-label="Desktop, 1280px">
									<ng-icon name="lucideLaptop" />
								</button>
								<button hlmToggleGroupItem class="flex-1" value="full" aria-label="Full width">
									<ng-icon name="lucideMaximize" />
								</button>
							</hlm-toggle-group>
						</div>
						<div class="flex flex-col gap-1.5 px-2">
							<span hlmLabel [nativeLabel]="false" class="text-muted-foreground text-xs">Theme</span>
							<hlm-toggle-group
								variant="outline"
								size="sm"
								class="w-full"
								aria-label="Preview theme"
								data-explorer="theme"
								[nullable]="false"
								[value]="[_store.state().previewTheme]"
								(valueChange)="_theme($event)"
							>
								<button hlmToggleGroupItem class="flex-1" value="app">Auto</button>
								<button hlmToggleGroupItem class="flex-1" value="light">Light</button>
								<button hlmToggleGroupItem class="flex-1" value="dark">Dark</button>
							</hlm-toggle-group>
						</div>
						<label hlmLabel class="flex items-center justify-between gap-2 px-2 text-sm font-normal">
							Right to left
							<hlm-switch
								data-explorer="rtl"
								[checked]="_store.state().previewDirection === 'rtl'"
								(checkedChange)="
									_store.dispatch({ type: 'preview-direction-selected', direction: $event ? 'rtl' : 'ltr' })
								"
							/>
						</label>
					</hlm-sidebar-group>

					@if (story.args.length > 0) {
						<hlm-sidebar-group class="gap-2 border-b">
							<div hlmSidebarGroupLabel>Args</div>
							@for (key of story.args; track key) {
								<div class="grid grid-cols-[5rem_1fr] items-center gap-2 px-2">
									<label hlmLabel class="font-mono text-xs" [for]="'arg-' + key">{{ key }}</label>
									<input
										hlmInput
										class="h-8 font-mono text-xs"
										[id]="'arg-' + key"
										[attr.data-arg]="key"
										[placeholder]="_default(details.args, key)"
										[value]="_value(key)"
										(change)="_arg(key, $event)"
									/>
								</div>
							}
							<p class="text-muted-foreground px-2 text-[11px]">
								Sets
								<code class="font-mono">?args=</code>
								on the page (applyTestArgs). Empty keeps the story's default.
							</p>
						</hlm-sidebar-group>
					}
				}

				<hlm-sidebar-group class="min-h-0 flex-1 gap-1">
					<div hlmSidebarGroupLabel class="justify-between pe-0">
						<span>Event log</span>
						<span class="flex items-center gap-1">
							<hlm-toggle-group
								size="sm"
								aria-label="Log scope"
								[nullable]="false"
								[value]="[_store.state().logScope]"
								(valueChange)="_scope($event)"
							>
								<button hlmToggleGroupItem class="h-6 px-2 text-[11px]" value="changes">Open/close</button>
								<button hlmToggleGroupItem class="h-6 px-2 text-[11px]" value="all">All</button>
							</hlm-toggle-group>
							<button
								hlmBtn
								variant="ghost"
								size="icon-sm"
								class="size-6"
								aria-label="Clear the log"
								[disabled]="_store.state().log.length === 0"
								(click)="_store.dispatch({ type: 'log-cleared' })"
							>
								<ng-icon name="lucideTrash2" />
							</button>
						</span>
					</div>
					<spartan-explorer-event-log data-explorer="event-log" [entries]="_store.log()" />
				</hlm-sidebar-group>
			</hlm-sidebar-content>
		</hlm-sidebar>
	`,
})
export class ExplorerInspector {
	protected readonly _store = inject(ExplorerStore);

	protected _value(key: string): string {
		const selection = this._store.selection();
		return selection.kind === 'story' ? (selection.args[key] ?? '') : '';
	}

	protected _default(args: readonly ExplorerArg[], key: string): string {
		const value = args.find((arg) => arg.key === key)?.value ?? '';
		return value.replace(/^'(.*)'$/, '$1');
	}

	protected _arg(key: string, event: Event): void {
		const value = (event.target as HTMLInputElement).value.trim();
		this._store.setArg(key, value === '' ? null : value);
	}

	protected _viewport(value: readonly unknown[]): void {
		const viewport = VIEWPORTS.find((candidate) => candidate === value[0]);
		if (viewport !== undefined) this._store.dispatch({ type: 'viewport-selected', viewport });
	}

	protected _theme(value: readonly unknown[]): void {
		const theme = THEMES.find((candidate) => candidate === value[0]);
		if (theme !== undefined) this._store.dispatch({ type: 'preview-theme-selected', theme });
	}

	protected _scope(value: readonly unknown[]): void {
		const scope = SCOPES.find((candidate) => candidate === value[0]);
		if (scope !== undefined) this._store.dispatch({ type: 'log-scope-selected', scope });
	}
}
