import type { BrnCloseWatch } from './brn-overlay-close-watch';
import type { BrnOriginPlace, BrnOverlayOrigin, BrnOverlayRegistration } from './brn-overlay-registration';

export interface BrnOriginHolder {
	readonly parent: BrnOverlayOrigin | null;
	readonly within: BrnOriginPlace;
}

const ON_PAGE: BrnOriginHolder = { parent: null, within: 'page' };

export interface BrnOpenOverlay {
	readonly kind: 'open';
	readonly overlay: BrnOverlayRegistration;
	readonly roots: readonly ShadowRoot[];
	readonly held: HTMLElement | null;
	readonly watch: BrnCloseWatch;
}

export interface BrnLeftOverlay {
	readonly kind: 'left';
	readonly popup: Element;
	readonly holder: BrnOriginHolder;
}

export type BrnOverlayMember = BrnOpenOverlay | BrnLeftOverlay;

export function brnHolder(overlay: BrnOverlayRegistration): BrnOriginHolder {
	return { parent: overlay.origin(), within: overlay.kind() };
}

export function brnOpenMembers(stack: readonly BrnOverlayMember[]): BrnOpenOverlay[] {
	return stack.filter((member): member is BrnOpenOverlay => member.kind === 'open');
}

function holderOf(stack: readonly BrnOverlayMember[], opener: HTMLElement): BrnOriginHolder {
	const holder = brnOpenMembers(stack)
		.map((member) => member.overlay)
		.filter((other) => other.popup?.()?.contains(opener))
		.at(-1);
	if (holder !== undefined) return brnHolder(holder);
	for (let node: Node | null = opener; node !== null; node = node.parentNode) {
		const left = stack.find((member) => member.kind === 'left' && member.popup === node);
		if (left?.kind === 'left') return left.holder;
	}
	return ON_PAGE;
}

export function brnOriginOf(stack: readonly BrnOverlayMember[], opener: HTMLElement | null): BrnOverlayOrigin {
	return Object.freeze({ opener, ...(opener === null ? ON_PAGE : holderOf(stack, opener)) });
}

export function brnLifetimeAnchor(origin: BrnOverlayOrigin | null): HTMLElement | null {
	let step = origin;
	while (step !== null && step.within === 'popup' && step.parent !== null) step = step.parent;
	return step?.opener ?? null;
}

export function brnReturnTarget(origin: BrnOverlayOrigin | null): HTMLElement | null {
	for (let step = origin; step !== null; step = step.parent) {
		if (step.opener?.isConnected) return step.opener;
	}
	return null;
}
