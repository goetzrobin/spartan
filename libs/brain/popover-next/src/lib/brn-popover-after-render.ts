import { DestroyRef, type Injector, afterNextRender } from '@angular/core';

export class BrnPopoverAfterRender {
	private readonly _destroyRef: DestroyRef;

	constructor(private readonly _injector: Injector) {
		this._destroyRef = _injector.get(DestroyRef);
	}

	public write(write: () => void): void {
		if (!this._destroyRef.destroyed) afterNextRender({ write }, { injector: this._injector });
	}

	public read(read: () => void): void {
		if (!this._destroyRef.destroyed) afterNextRender({ read }, { injector: this._injector });
	}
}
