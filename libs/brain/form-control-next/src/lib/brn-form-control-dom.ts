const FOCUS_VISIBLE = ':focus-visible';
const LABEL = 'label';
const LABEL_SUFFIX = '-label';
const DISABLED_MARK = 'data-disabled';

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

export function brnEnsureLabelId(label: HTMLLabelElement, controlId: string): string {
	if (label.id.length === 0) label.id = `${controlId}${LABEL_SUFFIX}`;
	return label.id;
}

export function brnMarkLabel(label: HTMLLabelElement, disabled: boolean): void {
	label.setAttribute(DISABLED_MARK, String(disabled));
}
