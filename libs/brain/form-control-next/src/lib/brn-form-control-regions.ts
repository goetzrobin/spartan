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
import type { BrnFormControlFocusScope } from './brn-form-control-token';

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

	constructor(
		private readonly _host: HTMLElement,
		private readonly _scope: BrnFormControlFocusScope,
		private readonly _browser: boolean,
		private readonly _focus: BrnFormControlFocus,
	) {}

	public register(element: HTMLElement): () => void {
		const focusin = (event: FocusEvent) => {
			this._focus.focused(event);
		};
		const focusout = (event: FocusEvent) => {
			this._focusedOut(event);
		};
		element.addEventListener('focusin', focusin);
		element.addEventListener('focusout', focusout);
		this._program.send({ type: 'registered', item: element });
		return () => {
			element.removeEventListener('focusin', focusin);
			element.removeEventListener('focusout', focusout);
			this._program.send({ type: 'unregistered', item: element });
			if (this._browser && this._scope === 'registered' && !this._holdsFocus())
				this._focus.left({ type: 'focus-lost' });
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

	private _holdsFocus(): boolean {
		return this._registered().some((region) => {
			const root = region.getRootNode();
			return (root instanceof Document || root instanceof ShadowRoot) && region.contains(root.activeElement);
		});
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
