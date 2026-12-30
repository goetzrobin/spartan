import { inject, InjectionToken, type Signal } from '@angular/core';

export interface BrnHostAttributes {
	readonly role: Signal<string | null> | null;
	readonly tabIndex: Signal<number> | null;
	readonly disabled: Signal<boolean>;
}

export interface BrnHostAttributeOwner {
	readonly hostAttributes: BrnHostAttributes;
}

export const BRN_HOST_ATTRIBUTE_OWNER = new InjectionToken<readonly BrnHostAttributeOwner[]>(
	'BRN_HOST_ATTRIBUTE_OWNER',
);

export function brnHostAttributeOwner(): BrnHostAttributes | null {
	const owners = inject(BRN_HOST_ATTRIBUTE_OWNER, { self: true, optional: true }) ?? [];
	if (owners.length > 1) {
		throw new Error(
			`${owners.length} parts on one element own its role, tabindex and disabled attributes. Only one part may own them. Fix: keep one of these parts on the element that has \`brnButton\`.`,
		);
	}
	return owners[0]?.hostAttributes ?? null;
}
