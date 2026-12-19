import { InjectionToken, type Provider } from '@angular/core';

export type BrnPortalOwnerRole = 'none' | 'plain' | 'group';

export const BRN_POPOVER_PORTAL_OWNER = new InjectionToken<BrnPortalOwnerRole>('BrnPopoverPortalOwner', {
	factory: () => 'none',
});

export function provideBrnPopoverPortalOwner(role: BrnPortalOwnerRole): Provider {
	return { provide: BRN_POPOVER_PORTAL_OWNER, useValue: role };
}

const BRN_OWNER_HIDDEN =
	'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; ' +
	'clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0';

export function brnPlacePortalOwner(
	role: BrnPortalOwnerRole,
	anchor: Node,
	portal: HTMLElement,
	portalId: () => string,
): HTMLElement | null {
	switch (role) {
		case 'none': {
			return null;
		}
		case 'plain': {
			return brnInsertOwner(anchor, portal, portalId, null);
		}
		case 'group': {
			return brnInsertOwner(anchor, portal, portalId, role);
		}
	}
}

function brnInsertOwner(
	anchor: Node,
	portal: HTMLElement,
	portalId: () => string,
	role: string | null,
): HTMLElement | null {
	const parent = anchor.parentNode;
	if (parent === null || anchor.ownerDocument === null) return null;
	portal.id = portalId();
	const owner = anchor.ownerDocument.createElement('span');
	if (role !== null) owner.setAttribute('role', role);
	owner.setAttribute('aria-owns', portal.id);
	owner.setAttribute('style', BRN_OWNER_HIDDEN);
	parent.insertBefore(owner, anchor.nextSibling);
	return owner;
}
