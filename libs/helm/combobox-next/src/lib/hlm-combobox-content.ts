import { Directive } from '@angular/core';
import { BrnComboboxPopup } from '@spartan-ng/brain/combobox-next';
import { provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmComboboxBox } from './hlm-combobox-box';

@Directive({
	selector: '[hlmComboboxContent],hlm-combobox-content',
	exportAs: 'hlmComboboxContent',
	providers: [
		provideHlmComboboxBox('none'),
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnComboboxPopup, inputs: ['id', 'positionerClass'] }],
	host: { 'data-slot': 'combobox-content' },
})
export class HlmComboboxContent {
	constructor() {
		classes(() => 'spartan-combobox-content group/combobox-content relative flex w-(--anchor-width) flex-col p-0');
	}
}
