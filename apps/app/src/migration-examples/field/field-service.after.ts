import { computed, inject, Injectable } from '@angular/core';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';

@Injectable()
export class UploadMessages {
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });

	public readonly ids = computed(() => this._labelable?.messageIds().join(' ') || null);

	public describe(id: string): void {
		this._labelable?.send({ type: 'message-registered', message: { kind: 'description', id } });
	}

	public undescribe(id: string): void {
		this._labelable?.send({ type: 'message-unregistered', id });
	}

	public fail(id: string): void {
		this._labelable?.send({ type: 'message-registered', message: { kind: 'error', id, shown: true } });
	}

	public recover(id: string): void {
		this._labelable?.send({ type: 'message-unregistered', id });
	}
}
