import { computed, Directive, effect, inject, input } from '@angular/core';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';

@Directive({
	selector: '[spartanServerError]',
	host: { role: 'alert', '[id]': 'id()', '[hidden]': '!_shown()', '[textContent]': 'message()' },
})
export class ServerError {
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });

	public readonly id = input.required<string>();
	public readonly message = input<string | null>(null);

	protected readonly _shown = computed(() => this.message() !== null);

	constructor() {
		effect((onCleanup) => {
			const id = this.id();
			this._labelable?.send({ type: 'message-registered', message: { kind: 'error', id, shown: this._shown() } });
			onCleanup(() => this._labelable?.send({ type: 'message-unregistered', id }));
		});
	}
}
