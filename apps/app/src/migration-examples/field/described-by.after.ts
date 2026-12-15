import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BrnFieldBinding } from '@spartan-ng/brain/field-next';

@Component({
	selector: 'spartan-color-picker',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFieldBinding],
	host: { '[attr.aria-describedby]': 'null' },
	template: `
		<button type="button" [attr.aria-describedby]="_describedBy()">Pick a color</button>
	`,
})
export class ColorPicker {
	private readonly _binding = inject(BrnFieldBinding);

	public readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

	protected readonly _describedBy = computed(() => this._binding.describedBy(this.ariaDescribedby()));
}
