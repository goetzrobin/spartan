import { ChangeDetectionStrategy, Component, computed, effect, inject, input, type OnDestroy } from '@angular/core';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';

let nextId = 0;

@Component({
	selector: 'spartan-error',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'spartan-error', role: 'alert', '[attr.id]': 'id()', '[hidden]': '!_shown()' },
	template: `
		@if (_shown()) {
			<ng-content />
		}
	`,
})
export class FieldMessage implements OnDestroy {
	private readonly _field = inject(BrnField);
	private readonly _a11y = inject(BrnFieldA11yService);
	private _registeredId: string | null = null;

	public readonly id = input(`spartan-error-${nextId++}`);
	public readonly validator = input<string>();

	protected readonly _shown = computed(() => {
		if (!this._field.controlState()?.spartanInvalid) return false;
		const errors = this._field.errors() ?? {};
		const validator = this.validator();
		return validator ? validator in errors : Object.keys(errors).length > 0;
	});

	private readonly _registration = effect(() => {
		const id = this.id();
		const shown = this._shown();
		if (this._registeredId !== null) this._a11y.unregisterError(this._registeredId);
		this._registeredId = shown ? id : null;
		if (shown) this._a11y.registerError(id);
	});

	ngOnDestroy(): void {
		this._registration.destroy();
		if (this._registeredId !== null) this._a11y.unregisterError(this._registeredId);
	}
}
