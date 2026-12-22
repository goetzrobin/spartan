import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';

@Component({
	selector: 'spartan-dropdown-menu-parts',
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDropdownMenu align="end" sideOffset="8">
			<button hlmDropdownMenuTrigger>File</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal="let ctx; context: { name: file }">
				<hlm-dropdown-menu-group>
					<hlm-dropdown-menu-label>{{ ctx.name }}</hlm-dropdown-menu-label>
					<button hlmDropdownMenuItem (activateDetails)="done.set('Copied')">Copy</button>
					<ng-container hlmDropdownMenuSub>
						<button hlmDropdownMenuSubTrigger>
							Share
							<hlm-dropdown-menu-sub-trigger-indicator />
						</button>
						<hlm-dropdown-menu-sub-content *hlmDropdownMenuPortal>
							<button hlmDropdownMenuItem (activateDetails)="done.set('Sent')">Email</button>
						</hlm-dropdown-menu-sub-content>
					</ng-container>
					<button hlmDropdownMenuCheckboxItem [checked]="pinned()" (checkedChange)="pinned.set($event)">
						Pinned
						<hlm-dropdown-menu-checkbox-item-indicator />
					</button>
				</hlm-dropdown-menu-group>
				<hlm-dropdown-menu-radio-group [value]="view()" (valueChange)="view.set($event)">
					<button hlmDropdownMenuRadioItem value="list">
						List
						<hlm-dropdown-menu-radio-item-indicator />
					</button>
					<button hlmDropdownMenuRadioItem value="grid">
						Grid
						<hlm-dropdown-menu-radio-item-indicator />
					</button>
				</hlm-dropdown-menu-radio-group>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
export class DropdownMenuParts {
	public readonly file = 'notes.txt';
	public readonly done = signal('');
	public readonly pinned = signal(true);
	public readonly view = signal<'list' | 'grid'>('list');
}
