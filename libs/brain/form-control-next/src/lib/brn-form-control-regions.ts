import { isDevMode, untracked } from '@angular/core';
import {
	BRN_NO_REGISTRATIONS,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	brnFocusStaysInside,
	brnProgram,
	brnRegistered,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core';
import {
	BRN_REGION_FOCUS_NONE,
	type BrnFormControlFocusScope,
	type BrnRegionFocus,
	type BrnRegionFocusCommand,
	type BrnRegionFocusEvent,
	nextBrnRegionFocus,
} from './model/brn-form-control-region-focus';

export const BRN_FORM_CONTROL_NO_REGION =
	"BrnFormControl: no focus region is registered. The control was provided with `focusScope: 'registered'`, so it notices no focus and the field is never touched or blurred. Fix: register each element that belongs to the control with `focusRegions.register(element)`, or provide `focusScope: 'host'`.";

export interface BrnFormControlFocus {
	focused(event: FocusEvent): void;
	left(event: { readonly type: 'blurred' | 'focus-lost' }): void;
}

export class BrnFormControlRegions {
	private readonly _program = brnProgram<
		BrnRegistrations<HTMLElement>,
		BrnRegistrationsEvent<HTMLElement>,
		never,
		null
	>({ initial: BRN_NO_REGISTRATIONS, update: nextBrnRegistrations, run: () => undefined });

	private readonly _held = brnProgram<
		BrnRegionFocus<HTMLElement>,
		BrnRegionFocusEvent<HTMLElement>,
		BrnRegionFocusCommand,
		null
	>({
		initial: BRN_REGION_FOCUS_NONE,
		update: (state, event) => nextBrnRegionFocus(state, event, this._scope),
		run: (command) => {
			switch (command.type) {
				case 'lose-focus': {
					this._focus.left({ type: 'focus-lost' });
				}
			}
		},
	});

	constructor(
		private readonly _host: HTMLElement,
		private readonly _scope: BrnFormControlFocusScope,
		private readonly _focus: BrnFormControlFocus,
	) {}

	public register(element: HTMLElement): () => void {
		const focusin = (event: FocusEvent) => {
			this._held.send({ type: 'region-entered', region: element });
			this._focus.focused(event);
		};
		const focusout = (event: FocusEvent) => {
			if (!brnFocusStaysInside(element, event)) this._held.send({ type: 'region-left', region: element });
			this._focusedOut(event);
		};
		element.addEventListener('focusin', focusin);
		element.addEventListener('focusout', focusout);
		this._program.send({ type: 'registered', item: element });
		return () => {
			element.removeEventListener('focusin', focusin);
			element.removeEventListener('focusout', focusout);
			this._program.send({ type: 'unregistered', item: element });
			this._held.send({ type: 'region-removed', region: element });
		};
	}

	public hostFocusedIn(event: FocusEvent): void {
		if (this._scope === 'host') this._focus.focused(event);
	}

	public hostFocusedOut(event: FocusEvent): void {
		if (this._scope === 'host') this._focusedOut(event);
	}

	public rendered(): void {
		if (this._scope === 'host' || !isDevMode() || this._registered().length > 0) return;
		console.warn(BRN_FORM_CONTROL_NO_REGION);
	}

	private _registered(): readonly HTMLElement[] {
		return brnRegistered(untracked(this._program.state));
	}

	private _focusedOut(event: FocusEvent): void {
		const regions = this._scope === 'host' ? [this._host, ...this._registered()] : this._registered();
		const stays = regions.some((region) => brnFocusStaysInside(region, event));
		if (!stays) this._focus.left({ type: 'blurred' });
	}
}
