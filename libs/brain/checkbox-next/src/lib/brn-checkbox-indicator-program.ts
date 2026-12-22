import { DestroyRef, inject, untracked } from '@angular/core';
import { type BrnIndicatorPresence, type BrnIndicatorSurface, brnIndicatorPresence } from '@spartan-ng/brain/core';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { type BrnCheckboxIndicatorListener, injectBrnCheckbox } from './brn-checkbox-token';

export function brnCheckboxIndicatorProgram(part: string, surface: BrnIndicatorSurface): BrnIndicatorPresence {
	const checkbox = injectBrnCheckbox(part);
	const presence = brnIndicatorPresence(surface);
	const owner = inject(BrnCheckboxProgram);
	const listener: BrnCheckboxIndicatorListener = {
		displayChanged: () => {
			presence.displayChanged(untracked(() => checkbox.shown()));
		},
	};
	owner.send({ type: 'indicator-added', indicator: listener });
	inject(DestroyRef).onDestroy(() => {
		owner.send({ type: 'indicator-removed', indicator: listener });
		presence.destroyed();
	});
	return presence;
}
