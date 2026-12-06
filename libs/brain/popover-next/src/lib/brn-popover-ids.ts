import { APP_ID, Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BrnPopoverIds {
	private readonly _app = inject(APP_ID);
	private _count = 0;

	next(part: string): string {
		return `brn-popover-${part}-${this._app}-${this._count++}`;
	}
}
