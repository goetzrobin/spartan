import { computed, inject, Injectable } from '@angular/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

@Injectable()
export class UploadMessages {
	private readonly _a11y = inject(BrnFieldA11yService, { optional: true });

	public readonly ids = computed(() => this._a11y?.describedBy() ?? null);

	public describe(id: string): void {
		this._a11y?.registerDescription(id);
	}

	public undescribe(id: string): void {
		this._a11y?.unregisterDescription(id);
	}

	public fail(id: string): void {
		this._a11y?.registerError(id);
	}

	public recover(id: string): void {
		this._a11y?.unregisterError(id);
	}
}
