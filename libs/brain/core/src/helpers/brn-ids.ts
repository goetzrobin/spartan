import { APP_ID, Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BrnIds {
	private readonly _app = inject(APP_ID);
	private _count = 0;

	public next(prefix: string): string {
		return `${prefix}${this._app}-${this._count++}`;
	}
}
