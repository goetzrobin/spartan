import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmMenubarImports } from '@spartan-ng/helm/menubar';

@Component({
	selector: 'spartan-menubar-parts',
	imports: [HlmDropdownMenuImports, HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-menubar>
			<button [hlmMenubarTrigger]="menu" [hlmMenubarTriggerData]="{ $implicit: { name: file } }" align="end">
				File
			</button>
		</hlm-menubar>
		<ng-template #menu let-ctx>
			<hlm-dropdown-menu sideOffset="2">
				<hlm-dropdown-menu-label>{{ ctx.name }}</hlm-dropdown-menu-label>
				<button hlmDropdownMenuItem (triggered)="done.set('Copied')">Copy</button>
				<button hlmDropdownMenuItem [hlmDropdownMenuSubTrigger]="share" align="start" side="right">
					Share
					<hlm-dropdown-menu-item-sub-indicator />
				</button>
				<button hlmDropdownMenuCheckbox [checked]="pinned()" (triggered)="pinned.set(!pinned())">
					Pinned
					<hlm-dropdown-menu-checkbox-indicator />
				</button>
				<button hlmDropdownMenuRadio [checked]="view() === 'list'" (triggered)="view.set('list')">
					List
					<hlm-dropdown-menu-radio-indicator />
				</button>
				<button hlmDropdownMenuRadio [checked]="view() === 'grid'" (triggered)="view.set('grid')">
					Grid
					<hlm-dropdown-menu-radio-indicator />
				</button>
			</hlm-dropdown-menu>
		</ng-template>
		<ng-template #share>
			<hlm-dropdown-menu-sub>
				<button hlmDropdownMenuItem (triggered)="done.set('Sent')">Email</button>
			</hlm-dropdown-menu-sub>
		</ng-template>
	`,
})
export class MenubarParts {
	public readonly file = 'notes.txt';
	public readonly done = signal('');
	public readonly pinned = signal(true);
	public readonly view = signal<'list' | 'grid'>('list');
}
