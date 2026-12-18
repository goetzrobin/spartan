import { Directive, effect, inject, input, type OnDestroy } from '@angular/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

let nextId = 0;

@Directive({
	selector: '[spartanHint]',
	host: { class: 'spartan-hint', '[attr.id]': 'id()' },
})
export class Hint implements OnDestroy {
	private readonly _a11y = inject(BrnFieldA11yService, { optional: true });
	private _registeredId: string | null = null;

	public readonly id = input(`spartan-hint-${nextId++}`);

	private readonly _registration = effect(() => {
		const id = this.id();
		if (this._registeredId !== null) this._a11y?.unregisterDescription(this._registeredId);
		this._a11y?.registerDescription(id);
		this._registeredId = id;
	});

	ngOnDestroy(): void {
		this._registration.destroy();
		if (this._registeredId !== null) this._a11y?.unregisterDescription(this._registeredId);
	}
}
