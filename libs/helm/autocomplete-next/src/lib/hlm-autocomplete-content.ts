import { Directive } from '@angular/core';
import { BrnAutocompletePopup } from '@spartan-ng/brain/autocomplete-next';
import { provideBrnPopoverPositionerClass } from '@spartan-ng/brain/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmAutocompleteBox } from './hlm-autocomplete-box';

@Directive({
	selector: '[hlmAutocompleteContent],hlm-autocomplete-content',
	exportAs: 'hlmAutocompleteContent',
	providers: [
		provideHlmAutocompleteBox('popup'),
		provideBrnPopoverPositionerClass(
			'z-50 data-anchor-hidden:invisible data-anchor-hidden:transition-none data-anchor-hidden:**:transition-none',
		),
	],
	hostDirectives: [{ directive: BrnAutocompletePopup, inputs: ['id', 'positionerClass'] }],
	host: { 'data-slot': 'autocomplete-content' },
})
export class HlmAutocompleteContent {
	constructor() {
		classes(
			() => 'group/autocomplete-content spartan-autocomplete-content flex w-(--anchor-width) flex-col p-0 outline-none',
		);
	}
}
