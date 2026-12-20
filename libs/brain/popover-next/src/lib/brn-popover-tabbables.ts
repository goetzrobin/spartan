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
