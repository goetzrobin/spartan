import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';

@Component({
	selector: 'hlm-command-dialog',
	exportAs: 'hlmCommandDialog',
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			(openChange)="openChange.emit($event)"
			(openChangeComplete)="openChangeComplete.emit($event)"
		>
			<ng-content select="[hlmDialogTrigger]" />
			<hlm-dialog-content
				*hlmDialogPortal
				data-slot="command-dialog"
				class="spartan-command-dialog top-1/3 translate-y-0 overflow-hidden p-0"
				[showCloseButton]="showCloseButton()"
			>
				<hlm-dialog-header class="sr-only">
					<h2 hlmDialogTitle>{{ title() }}</h2>
					<p hlmDialogDescription>{{ description() }}</p>
				</hlm-dialog-header>
				<ng-content />
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
export class HlmCommandDialog {
	public readonly title = input<string>('Command Palette');
	public readonly description = input<string>('Search for a command to run...');
	public readonly open = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly defaultOpen = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });
	public readonly showCloseButton = input<boolean | undefined, unknown>(false, { transform: brnOptionalBoolean });
	public readonly openChange = output<boolean>();
	public readonly openChangeComplete = output<boolean>();
}
