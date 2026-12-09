import { Directive, input } from '@angular/core';
import { BrnField } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';
import { cva, VariantProps } from 'class-variance-authority';

const fieldVariants = cva('spartan-field group/field data-invalid:text-destructive flex w-full', {
	variants: {
		orientation: {
			vertical: 'spartan-field-orientation-vertical flex-col *:w-full [&>.sr-only]:w-auto',
			horizontal: [
				'spartan-field-orientation-horizontal flex-row items-center',
				'*:data-[slot=field-label]:flex-auto',
				'has-[>[data-slot=field-content]]:items-start has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
			],
			responsive: [
				'spartan-field-orientation-responsive flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto [&>.sr-only]:w-auto',
				'@md/field-group:*:data-[slot=field-label]:flex-auto',
				'@md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
			],
		},
	},
	defaultVariants: {
		orientation: 'vertical',
	},
});

export type FieldVariants = VariantProps<typeof fieldVariants>;

@Directive({
	selector: '[hlmField],hlm-field',
	exportAs: 'hlmField',
	hostDirectives: [
		{
			directive: BrnField,
			inputs: [
				'name',
				'disabled',
				'invalid',
				'data-invalid',
				'touched',
				'dirty',
				'validate',
				'validationMode',
				'validationDebounceTime',
				'forceInvalid',
				'showErrors',
			],
		},
	],
	host: {
		role: 'group',
		'data-slot': 'field',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class HlmField {
	public readonly orientation = input<FieldVariants['orientation']>('vertical');

	constructor() {
		classes(() => fieldVariants({ orientation: this.orientation() }));
	}
}
