import { Injectable, inject } from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';

@Injectable({ providedIn: 'root' })
export class BrnPopoverIds {
	private readonly _ids = inject(BrnIds);

	next(part: string): string {
		return this._ids.next(`brn-popover-${part}-`);
	}
}
