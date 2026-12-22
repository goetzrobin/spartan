import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmContextMenuImports } from '@spartan-ng/helm/context-menu-next';

@Component({
	selector: 'spartan-context-menu-parts',
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmContextMenu align="end" sideOffset="8">
			<div hlmContextMenuTrigger>File</div>
			<hlm-context-menu-content *hlmContextMenuPortal="let ctx; context: { name: file }">
				<hlm-context-menu-group>
					<hlm-context-menu-label>{{ ctx.name }}</hlm-context-menu-label>
					<button hlmContextMenuItem (activateDetails)="done.set('Copied')">Copy</button>
					<ng-container hlmContextMenuSub>
						<button hlmContextMenuSubTrigger>
							Share
							<hlm-context-menu-sub-trigger-indicator />
						</button>
						<hlm-context-menu-sub-content *hlmContextMenuPortal>
							<button hlmContextMenuItem (activateDetails)="done.set('Sent')">Email</button>
						</hlm-context-menu-sub-content>
					</ng-container>
					<button hlmContextMenuCheckboxItem [checked]="pinned()" (checkedChange)="pinned.set($event)">
						Pinned
						<hlm-context-menu-checkbox-item-indicator />
					</button>
				</hlm-context-menu-group>
				<hlm-context-menu-radio-group [value]="view()" (valueChange)="view.set($event)">
					<button hlmContextMenuRadioItem value="list">
						List
						<hlm-context-menu-radio-item-indicator />
					</button>
					<button hlmContextMenuRadioItem value="grid">
						Grid
						<hlm-context-menu-radio-item-indicator />
					</button>
				</hlm-context-menu-radio-group>
			</hlm-context-menu-content>
		</ng-container>
	`,
})
export class ContextMenuParts {
	public readonly file = 'notes.txt';
	public readonly done = signal('');
	public readonly pinned = signal(true);
	public readonly view = signal<'list' | 'grid'>('list');
}
