export type BrnFieldOuterControl<Control> =
	| { readonly kind: 'none' }
	| { readonly kind: 'claimed-by-outer-binding'; readonly control: Control }
	| { readonly kind: 'unclaimed'; readonly control: Control };

export function brnFieldOuterControl<Control>(
	inherited: Control | null,
	outerBindingClaim: Control | null,
): BrnFieldOuterControl<Control> {
	if (inherited === null) return { kind: 'none' };
	if (outerBindingClaim === inherited) return { kind: 'claimed-by-outer-binding', control: inherited };
	return { kind: 'unclaimed', control: inherited };
}

export function brnFieldClaimedControl<Control>(
	own: Control | null,
	outer: BrnFieldOuterControl<Control>,
): Control | null {
	switch (outer.kind) {
		case 'none':
		case 'claimed-by-outer-binding': {
			return own;
		}
		case 'unclaimed': {
			return outer.control;
		}
	}
}

export function brnFieldFormsOwner<Control>(
	own: Control | null,
	outer: BrnFieldOuterControl<Control>,
	self: string,
	outerOwner: string | null,
): string {
	if (own !== null || outerOwner === null) return self;
	switch (outer.kind) {
		case 'none':
		case 'unclaimed': {
			return self;
		}
		case 'claimed-by-outer-binding': {
			return outerOwner;
		}
	}
}
