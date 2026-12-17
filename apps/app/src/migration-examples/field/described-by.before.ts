import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

@Component({
	selector: 'spartan-color-picker',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { '[attr.aria-describedby]': 'null' },
	template: `
		<button type="button" [attr.aria-describedby]="_describedBy()">Pick a color</button>
	`,
})
export class ColorPicker {
	private readonly _a11y = inject(BrnFieldA11yService, { optional: true });

	public readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

	protected readonly _describedBy = computed(
		() => [this.ariaDescribedby(), this._a11y?.describedBy()].filter(Boolean).join(' ') || null,
	);
}
