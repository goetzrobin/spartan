const TABBABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function namedRadio(element: HTMLElement): HTMLInputElement | null {
	return element instanceof HTMLInputElement && element.type === 'radio' && element.name !== '' ? element : null;
}

function sameGroup(radio: HTMLInputElement, other: HTMLInputElement | null): other is HTMLInputElement {
	return other !== null && other.name === radio.name && other.form === radio.form;
}

function tabbableRadio(element: HTMLElement, candidates: readonly HTMLElement[]): boolean {
	const radio = namedRadio(element);
	if (radio === null) return true;
	const group = candidates.map(namedRadio).filter((other) => sameGroup(radio, other));
	const checked = group.find((other) => other.checked);
	return (checked ?? group[0]) === radio;
}

export function brnTabbables(root: ParentNode): HTMLElement[] {
	const candidates = Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
		(element) => element.getAttribute('tabindex') !== '-1' && !element.closest('[hidden], [inert]'),
	);
	return candidates.filter((element) => tabbableRadio(element, candidates));
}

function follows(element: Element, later: Element): boolean {
	return (element.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function nearest(anchor: Element, step: 1 | -1, order: readonly HTMLElement[]): HTMLElement | null {
	if (!anchor.isConnected) return null;
	if (step === 1) return order.find((element) => follows(anchor, element)) ?? null;
	return order.filter((element) => follows(element, anchor)).at(-1) ?? null;
}

export function brnTabbableBeside(anchor: Element, step: 1 | -1, skipped: Element | null): HTMLElement | null {
	const root = anchor.getRootNode();
	const shadow = root instanceof ShadowRoot ? root : null;
	const order = brnTabbables(shadow ?? anchor.ownerDocument).filter(
		(element) => !skipped?.contains(element) && element.checkVisibility({ visibilityProperty: true }),
	);
	const near = nearest(anchor, step, order);
	if (near !== null) return near;
	if (shadow !== null) return brnTabbableBeside(shadow.host, step, skipped);
	return order.at(step === 1 ? 0 : -1) ?? null;
}
