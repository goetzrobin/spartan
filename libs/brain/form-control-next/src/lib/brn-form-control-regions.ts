import { untracked } from '@angular/core';
import {
	BRN_NO_REGISTRATIONS,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	brnFocusStaysInside,
	brnProgram,
	brnRegistered,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core';

export interface BrnFormControlFocus {
	focused(event: FocusEvent): void;
	blurred(): void;
}

export class BrnFormControlRegions {
	private readonly _program = brnProgram<
		BrnRegistrations<HTMLElement>,
		BrnRegistrationsEvent<HTMLElement>,
		never,
		null
	>({ initial: BRN_NO_REGISTRATIONS, update: nextBrnRegistrations, run: () => undefined });

	constructor(
		private readonly _host: HTMLElement,
		private readonly _focus: BrnFormControlFocus,
	) {}

	public register(element: HTMLElement): () => void {
		const focusin = (event: FocusEvent) => {
			this._focus.focused(event);
		};
		const focusout = (event: FocusEvent) => {
			this.focusedOut(event);
		};
		element.addEventListener('focusin', focusin);
		element.addEventListener('focusout', focusout);
		this._program.send({ type: 'registered', item: element });
		return () => {
			element.removeEventListener('focusin', focusin);
			element.removeEventListener('focusout', focusout);
			this._program.send({ type: 'unregistered', item: element });
		};
	}

	public focusedOut(event: FocusEvent): void {
		const regions = brnRegistered(untracked(this._program.state));
		const stays = [this._host, ...regions].some((region) => brnFocusStaysInside(region, event));
		if (!stays) this._focus.blurred();
	}
}
