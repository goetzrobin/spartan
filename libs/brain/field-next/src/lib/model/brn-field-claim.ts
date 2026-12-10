export interface BrnFieldOuterClaim<Control> {
	readonly control: Control | null;
	readonly owner: string;
	readonly sameField: boolean;
}

export type BrnFieldOuterControl<Control> =
	| { readonly kind: 'none' }
	| { readonly kind: 'claimed-by-outer-binding'; readonly control: Control; readonly owner: string }
	| { readonly kind: 'claimed-in-another-field'; readonly control: Control }
	| { readonly kind: 'outside-the-field'; readonly control: Control }
	| { readonly kind: 'unclaimed'; readonly control: Control };

export type BrnFieldAbove<Control> =
	{ readonly kind: 'field'; readonly control: Control | null } | { readonly kind: 'no-field' };

export interface BrnFieldBindingClaim<Control> {
	readonly control: Control | null;
	readonly owner: string;
}

export function brnFieldOuterControl<Control>(
	inherited: Control | null,
	outer: BrnFieldOuterClaim<Control> | null,
	above: BrnFieldAbove<Control>,
): BrnFieldOuterControl<Control> {
	if (inherited === null) return { kind: 'none' };
	if (outer !== null && outer.control === inherited) {
		return outer.sameField
			? { kind: 'claimed-by-outer-binding', control: inherited, owner: outer.owner }
			: { kind: 'claimed-in-another-field', control: inherited };
	}
	const outside = above.kind === 'no-field' || above.control === inherited;
	return outside ? { kind: 'outside-the-field', control: inherited } : { kind: 'unclaimed', control: inherited };
}

export function brnFieldBindingClaim<Control>(
	own: Control | null,
	outer: BrnFieldOuterControl<Control>,
	self: string,
): BrnFieldBindingClaim<Control> {
	switch (outer.kind) {
		case 'none': {
			return { control: own, owner: self };
		}
		case 'claimed-by-outer-binding': {
			return own === null ? { control: null, owner: outer.owner } : { control: own, owner: self };
		}
		case 'claimed-in-another-field':
		case 'outside-the-field': {
			return { control: own ?? outer.control, owner: self };
		}
		case 'unclaimed': {
			return { control: outer.control, owner: self };
		}
	}
}
