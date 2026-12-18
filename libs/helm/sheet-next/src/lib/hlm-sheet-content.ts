import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import { BrnSheetPopup } from '@spartan-ng/brain/sheet-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';
import { HlmSheetClose } from './hlm-sheet-parts';

@Component({
	selector: 'hlm-sheet-content',
	exportAs: 'hlmSheetContent',
	imports: [HlmButton, HlmSheetClose, NgIcon],
	providers: [provideIcons({ lucideX })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnSheetPopup, inputs: ['side'] }],
	host: { 'data-slot': 'sheet-content' },
	template: `
		<ng-content />

		@if (showCloseButton()) {
			<button hlmBtn variant="ghost" size="icon-sm" class="spartan-sheet-close" hlmSheetClose>
				<span class="sr-only">{{ closeLabel() }}</span>
				<ng-icon name="lucideX" />
			</button>
		}
	`,
})
export class HlmSheetContent {
	public readonly showCloseButton = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly closeLabel = input('Close');

	constructor() {
		classes(() => [
			'spartan-sheet-content z-50',
			'data-ending-style:opacity-0 data-starting-style:opacity-0',
			'data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem]',
			'data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem]',
			'data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem]',
			'data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem]',
		]);
	}
}
