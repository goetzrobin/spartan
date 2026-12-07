import type { SimpleChange } from '@angular/core';
import type { BrnInitialFocus } from './brn-popover-api';
import type { BrnPopoverContext, BrnPopoverState } from './model/brn-popover-model';

export interface BrnPopoverBehavior {
	closeOnEscape(): boolean;
	closeOnOutsidePress(): boolean;
	closeOnFocusOut(): boolean;
	hoverReleasesProgramPin(): boolean;
	opensByDefault(): boolean;
	transitioned(before: BrnPopoverState, after: BrnPopoverState): void;
	initialFocus(): BrnInitialFocus;
	role(): 'dialog' | 'alertdialog';
}

export class BrnPopoverBehaviors implements BrnPopoverBehavior {
	private _source: Partial<BrnPopoverBehavior> = {};

	public use(source: Partial<BrnPopoverBehavior>): void {
		this._source = { ...this._source, ...source };
	}

	public closeOnEscape(): boolean {
		return this._source.closeOnEscape?.() ?? true;
	}

	public closeOnOutsidePress(): boolean {
		return this._source.closeOnOutsidePress?.() ?? true;
	}

	public closeOnFocusOut(): boolean {
		return this._source.closeOnFocusOut?.() ?? true;
	}

	public hoverReleasesProgramPin(): boolean {
		return this._source.hoverReleasesProgramPin?.() ?? false;
	}

	public opensByDefault(): boolean {
		return this._source.opensByDefault?.() ?? true;
	}

	public transitioned(before: BrnPopoverState, after: BrnPopoverState): void {
		if (before !== after) this._source.transitioned?.(before, after);
	}

	public initialFocus(): BrnInitialFocus {
		return this._source.initialFocus?.() ?? true;
	}

	public role(): 'dialog' | 'alertdialog' {
		return this._source.role?.() ?? 'dialog';
	}

	public dismissal(): Pick<
		BrnPopoverContext,
		'closeOnEscape' | 'closeOnOutsidePress' | 'closeOnFocusOut' | 'hoverReleasesProgramPin'
	> {
		return {
			closeOnEscape: this.closeOnEscape(),
			closeOnOutsidePress: this.closeOnOutsidePress(),
			closeOnFocusOut: this.closeOnFocusOut(),
			hoverReleasesProgramPin: this.hoverReleasesProgramPin(),
		};
	}
}

export function brnCheckPopoverInputs(
	handle: SimpleChange | undefined,
	open: boolean | undefined,
	defaultOpen: boolean,
): void {
	if (handle !== undefined && !handle.firstChange) {
		throw new Error("BrnPopover: a popover's handle cannot change once it is set.");
	}
	if (open !== undefined && defaultOpen) {
		throw new Error('BrnPopover: use either [open] (controlled) or defaultOpen (uncontrolled), not both.');
	}
}
