import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmMenubarImports } from '@spartan-ng/helm/menubar-next';

@Component({
	selector: 'spartan-menubar-parts',
	imports: [HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-menubar>
			<ng-container hlmMenubarMenu align="end" sideOffset="8">
				<button hlmMenubarTrigger>File</button>
				<hlm-menubar-content *hlmMenubarPortal="let ctx; context: { name: file }">
					<hlm-menubar-group>
						<hlm-menubar-label>{{ ctx.name }}</hlm-menubar-label>
						<button hlmMenubarItem (activateDetails)="done.set('Copied')">Copy</button>
						<ng-container hlmMenubarSub>
							<button hlmMenubarSubTrigger>
								Share
								<hlm-menubar-sub-trigger-indicator />
							</button>
							<hlm-menubar-sub-content *hlmMenubarPortal>
								<button hlmMenubarItem (activateDetails)="done.set('Sent')">Email</button>
							</hlm-menubar-sub-content>
						</ng-container>
						<button hlmMenubarCheckboxItem [checked]="pinned()" (checkedChange)="pinned.set($event)">
							Pinned
							<hlm-menubar-checkbox-item-indicator />
						</button>
					</hlm-menubar-group>
					<hlm-menubar-radio-group [value]="view()" (valueChange)="view.set($event)">
						<button hlmMenubarRadioItem value="list">
							List
							<hlm-menubar-radio-item-indicator />
						</button>
						<button hlmMenubarRadioItem value="grid">
							Grid
							<hlm-menubar-radio-item-indicator />
						</button>
					</hlm-menubar-radio-group>
				</hlm-menubar-content>
			</ng-container>
		</hlm-menubar>
	`,
})
export class MenubarParts {
	public readonly file = 'notes.txt';
	public readonly done = signal('');
	public readonly pinned = signal(true);
	public readonly view = signal<'list' | 'grid'>('list');
}
