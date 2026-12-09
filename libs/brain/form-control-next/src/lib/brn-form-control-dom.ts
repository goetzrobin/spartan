const FOCUS_VISIBLE = ':focus-visible';
const LABEL = 'label';
const LABEL_SUFFIX = '-label';
const DISABLED_MARK = 'data-disabled';
const ID = 'id';

export const BRN_VISUALLY_HIDDEN_INPUT =
	'position: absolute; clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0; padding: 0; width: 1px; height: 1px; margin: -1px;';

export function brnFocusIsVisible(event: FocusEvent): boolean {
	return event.target instanceof Element && event.target.matches(FOCUS_VISIBLE);
}

export function brnFocusStaysInside(host: HTMLElement, event: FocusEvent): boolean {
	return event.relatedTarget instanceof Node && host.contains(event.relatedTarget);
}

export function brnLabelOf(host: HTMLElement, document: Document, controlId: string): HTMLLabelElement | null {
	return host.closest(LABEL) ?? document.querySelector<HTMLLabelElement>(`${LABEL}[for="${CSS.escape(controlId)}"]`);
}

export function brnLabelRef(
	label: HTMLLabelElement,
	controlId: string,
	fieldLabelId: string | null,
): { id: string; exists: boolean; owner: 'control' | 'field' } {
	const owner = label.id.length > 0 && label.id === fieldLabelId ? 'field' : 'control';
	return label.id.length > 0
		? { id: label.id, exists: true, owner }
		: { id: `${controlId}${LABEL_SUFFIX}`, exists: false, owner };
}

export function brnAssignLabelId(label: HTMLLabelElement | null, id: string): void {
	if (label !== null && label.id.length === 0) label.id = id;
}

export function brnMarkLabel(document: Document, id: string, disabled: boolean): void {
	document.getElementById(id)?.setAttribute(DISABLED_MARK, String(disabled));
}

export function brnUnmarkLabel(document: Document, id: string, generated: boolean): void {
	const label = document.getElementById(id);
	if (label === null) return;
	label.removeAttribute(DISABLED_MARK);
	if (generated) label.removeAttribute(ID);
}
