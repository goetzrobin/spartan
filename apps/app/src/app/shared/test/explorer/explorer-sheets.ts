import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { ExplorerInspector } from './explorer-inspector';
import { ExplorerNavigation } from './explorer-navigation';
import type { ExplorerPanel } from './explorer-state';
import { ExplorerStore } from './explorer-store';

/** Below 1024px: the story list and the controls, each in a drawer. */
@Component({
	selector: 'spartan-explorer-sheets',
	imports: [HlmDialogImports, ExplorerInspector, ExplorerNavigation],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDialog [open]="_store.state().sheet === 'navigation'" (openChange)="_sheet('navigation', $event)">
			<hlm-dialog-content
				class="top-0 left-0 h-svh w-72 max-w-[85vw] translate-x-0 translate-y-0 gap-0 rounded-none p-0 sm:max-w-[85vw] rtl:translate-x-0"
				data-explorer="navigation-sheet"
				[showCloseButton]="false"
				*hlmDialogPortal
			>
				<h2 hlmDialogTitle class="sr-only">Stories</h2>
				<spartan-explorer-navigation class="h-full" />
			</hlm-dialog-content>
		</ng-container>
		<ng-container hlmDialog [open]="_store.state().sheet === 'inspector'" (openChange)="_sheet('inspector', $event)">
			<hlm-dialog-content
				class="top-0 right-0 left-auto h-svh w-80 max-w-[90vw] translate-x-0 translate-y-0 gap-0 rounded-none p-0 sm:max-w-[90vw] rtl:translate-x-0"
				data-explorer="inspector-sheet"
				*hlmDialogPortal
			>
				<h2 hlmDialogTitle class="sr-only">Controls</h2>
				<spartan-explorer-inspector class="h-full" />
			</hlm-dialog-content>
		</ng-container>
	`,
})
export class ExplorerSheets {
	protected readonly _store = inject(ExplorerStore);

	protected _sheet(panel: ExplorerPanel, open: boolean): void {
		this._store.dispatch({ type: 'sheet-open-changed', panel, open });
	}
}
