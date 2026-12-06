const TABBABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function brnTabbables(root: ParentNode): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
		(element) => element.getAttribute('tabindex') !== '-1' && !element.closest('[hidden], [inert]'),
	);
}
