import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import { BrnDialogPopup } from '@spartan-ng/brain/dialog-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';
import { HlmDialogClose } from './hlm-dialog-parts';

@Component({
	selector: 'hlm-dialog-content',
	exportAs: 'hlmDialogContent',
	imports: [HlmButton, HlmDialogClose, NgIcon],
	providers: [provideIcons({ lucideX })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnDialogPopup],
	host: { 'data-slot': 'dialog-content' },
	template: `
		<ng-content />

		@if (showCloseButton()) {
			<button hlmBtn variant="ghost" size="icon-sm" class="spartan-dialog-close" hlmDialogClose>
				<span class="sr-only">{{ closeLabel() }}</span>
				<ng-icon name="lucideX" />
			</button>
		}
	`,
})
export class HlmDialogContent {
	public readonly showCloseButton = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly closeLabel = input('Close');

	constructor() {
		classes(
			() => 'spartan-dialog-content fixed top-1/2 left-1/2 z-50 w-full -translate-x-1/2 -translate-y-1/2 outline-none',
		);
	}
}
