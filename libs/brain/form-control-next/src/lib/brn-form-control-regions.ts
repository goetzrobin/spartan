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
	"BrnFormControl: no focus region is registered. The control was provided with `focusScope: 'registered'`, so it notices no focus, and the field is neither touched nor blurred, until one is registered. Nothing is wrong when its parts only render later. Fix: register each element that belongs to the control with `focusRegions.register(element)`, or provide `focusScope: 'host'`.";

export const BRN_FORM_CONTROL_REGION_OUTSIDE =
	"BrnFormControl: the registered element is outside the control. With `focusScope: 'registered'` the control hears the focus on its host only, so it would never notice this element. Fix: register an element inside the control, or provide `focusScope: 'host'`.";

export interface BrnFormControlFocus {
	focused(event: FocusEvent): void;
	left(event: { readonly type: 'blurred' | 'focus-lost' }): void;
}

function seenFrom(host: HTMLElement, element: HTMLElement): HTMLElement | null {
	if (host.contains(element)) return element;
	const root = element.getRootNode();
	return root instanceof ShadowRoot && root.host instanceof HTMLElement ? seenFrom(host, root.host) : null;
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
		run: () => {
			this._focus.left({ type: 'focus-lost' });
		},
	});

	constructor(
		private readonly _host: HTMLElement,
		private readonly _scope: BrnFormControlFocusScope,
		private readonly _focus: BrnFormControlFocus,
	) {}

	public register(element: HTMLElement): () => void {
		if (this._scope === 'registered' && element.isConnected && seenFrom(this._host, element) === null) {
			throw new Error(BRN_FORM_CONTROL_REGION_OUTSIDE);
		}
		const deafen = this._scope === 'host' ? this._listen(element) : () => undefined;
		this._program.send({ type: 'registered', item: element });
		return () => {
			deafen();
			this._program.send({ type: 'unregistered', item: element });
			this._held.send({ type: 'region-removed', region: element });
		};
	}

	public hostFocusedIn(event: FocusEvent): void {
		if (this._scope === 'host') {
			this._focus.focused(event);
			return;
		}
		const region = this._regionOf(event);
		if (region !== undefined) this._entered(region, event);
	}

	public hostFocusedOut(event: FocusEvent): void {
		if (this._scope === 'host') {
			this._focusedOut(event);
			return;
		}
		const region = this._regionOf(event);
		if (region !== undefined) this._left(region, event);
	}

	public rendered(): void {
		if (this._scope === 'host' || !isDevMode() || this._registered().length > 0) return;
		console.warn(BRN_FORM_CONTROL_NO_REGION);
	}

	private _listen(element: HTMLElement): () => void {
		const focusin = (event: FocusEvent) => {
			this._entered(element, event);
		};
		const focusout = (event: FocusEvent) => {
			this._left(element, event);
		};
		element.addEventListener('focusin', focusin);
		element.addEventListener('focusout', focusout);
		return () => {
			element.removeEventListener('focusin', focusin);
			element.removeEventListener('focusout', focusout);
		};
	}

	private _entered(region: HTMLElement, event: FocusEvent): void {
		this._held.send({ type: 'region-entered', region });
		this._focus.focused(event);
	}

	private _left(region: HTMLElement, event: FocusEvent): void {
		if (!brnFocusStaysInside(this._seen(region), event)) this._held.send({ type: 'region-left', region });
		this._focusedOut(event);
	}

	private _regionOf({ target }: FocusEvent): HTMLElement | undefined {
		if (!(target instanceof Node)) return undefined;
		const around = this._registered().filter((region) => this._seen(region).contains(target));
		return around.find((region) => !around.some((other) => other !== region && seenFrom(other, region) !== null));
	}

	private _seen(region: HTMLElement): HTMLElement {
		return this._scope === 'host' ? region : (seenFrom(this._host, region) ?? region);
	}

	private _registered(): readonly HTMLElement[] {
		return brnRegistered(untracked(this._program.state));
	}

	private _focusedOut(event: FocusEvent): void {
		const regions = this._scope === 'host' ? [this._host, ...this._registered()] : this._registered();
		const stays = regions.some((region) => brnFocusStaysInside(this._seen(region), event));
		if (!stays) this._focus.left({ type: 'blurred' });
	}
}
