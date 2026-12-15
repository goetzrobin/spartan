import { computed, Directive, effect, inject, input, type OnDestroy } from '@angular/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

@Directive({
	selector: '[spartanServerError]',
	host: { role: 'alert', '[id]': 'id()', '[hidden]': '!_shown()', '[textContent]': 'message()' },
})
export class ServerError implements OnDestroy {
	private readonly _a11y = inject(BrnFieldA11yService, { optional: true });
	private _registeredId: string | null = null;

	public readonly id = input.required<string>();
	public readonly message = input<string | null>(null);

	protected readonly _shown = computed(() => this.message() !== null);

	private readonly _registration = effect(() => {
		const id = this.id();
		const shown = this._shown();
		if (this._registeredId !== null) this._a11y?.unregisterError(this._registeredId);
		this._registeredId = shown ? id : null;
		if (shown) this._a11y?.registerError(id);
	});

	ngOnDestroy(): void {
		this._registration.destroy();
		if (this._registeredId !== null) this._a11y?.unregisterError(this._registeredId);
	}
}
