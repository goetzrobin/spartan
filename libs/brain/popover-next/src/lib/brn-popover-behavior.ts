import type { OutputEmitterRef, SimpleChange } from '@angular/core';
import type { BrnInitialFocus, BrnPopoverChangeDetails } from './brn-popover-api';
import type {
	BrnOwnerRemoved,
	BrnPopoverChange,
	BrnPopoverCommand,
	BrnPopoverContext,
} from './model/brn-popover-model';

export type BrnPopoverAnnouncement = Extract<
	BrnPopoverCommand,
	{ type: 'announce-opened' | 'announce-closed' | 'announce-hidden' }
>;

export interface BrnPopoverBehavior {
	closeOnEscape(): boolean;
	closeOnOutsidePress(): boolean;
	closeOnFocusOut(): boolean;
	hoverReleasesProgramPin(): boolean;
	opensByDefault(): boolean;
	ownerRemoved(): BrnOwnerRemoved;
	announced(announcement: BrnPopoverAnnouncement): void;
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

	public ownerRemoved(): BrnOwnerRemoved {
		return this._source.ownerRemoved?.() ?? 'detach';
	}

	public announced(announcement: BrnPopoverAnnouncement): void {
		this._source.announced?.(announcement);
	}

	public initialFocus(): BrnInitialFocus {
		return this._source.initialFocus?.() ?? true;
	}

	public role(): 'dialog' | 'alertdialog' {
		return this._source.role?.() ?? 'dialog';
	}

	public dismissal(): Pick<
		BrnPopoverContext,
		| 'closeOnEscape'
		| 'closeOnOutsidePress'
		| 'closeOnFocusOut'
		| 'hoverReleasesProgramPin'
		| 'ownerRemoved'
		| 'announces'
	> {
		return {
			ownerRemoved: this.ownerRemoved(),
			announces: this._source.announced !== undefined,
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

export function brnRequestAllowed(
	details: OutputEmitterRef<BrnPopoverChangeDetails>,
	request: BrnPopoverChange | null,
): boolean {
	if (request === null) return true;
	let cancelled = false;
	details.emit({
		...request,
		cancel: () => {
			cancelled = true;
		},
	});
	return !cancelled;
}
