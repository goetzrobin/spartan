import type { ComponentFixture } from '@angular/core/testing';

export const PANEL_CONTENT_1 = 'Panel contents 1';
export const PANEL_CONTENT_2 = 'Panel contents 2';

export function frame(): Promise<void> {
	return new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
}

export async function settle(fixture: ComponentFixture<unknown>, passes = 3): Promise<void> {
	for (let pass = 0; pass < passes; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
	}
	fixture.detectChanges();
}

export function fireBeforeMatch(element: Element): void {
	element.dispatchEvent(new Event('beforematch', { bubbles: true, cancelable: false }));
}

function motionGuards(): HTMLStyleElement[] {
	return Array.from(document.head.querySelectorAll('style')).filter((style) =>
		(style.textContent ?? '').includes('transition: none !important'),
	);
}

export function allowMotion(): () => void {
	const guards = motionGuards();
	for (const guard of guards) guard.disabled = true;
	return () => {
		for (const guard of guards) guard.disabled = false;
	};
}

export function addStyles(css: string): () => void {
	const style = document.createElement('style');
	style.textContent = css;
	document.head.appendChild(style);
	return () => {
		style.remove();
	};
}

export interface ItemParts {
	readonly item?: string;
	readonly header?: string;
	readonly trigger?: string;
	readonly panel?: string;
	readonly presence?: boolean;
}

export function itemOf(index: 1 | 2, parts: ItemParts = {}): string {
	const content = index === 1 ? PANEL_CONTENT_1 : PANEL_CONTENT_2;
	const presence = parts.presence === false ? '' : '*brnAccordionPresence';
	return `
		<div brnAccordionItem data-testid="item${index}" ${parts.item ?? ''}>
			<h3 brnAccordionHeader ${parts.header ?? ''}>
				<button brnAccordionTrigger ${parts.trigger ?? ''}>Trigger ${index}</button>
			</h3>
			<div ${presence} brnAccordionContent data-testid="panel${index}" ${parts.panel ?? ''}>${content}</div>
		</div>`;
}

export function accordionOf(root: string, ...items: readonly string[]): string {
	return `<div brnAccordion data-testid="root" ${root}>${items.join('')}</div>`;
}

export function two<T>(list: readonly T[]): [T, T] {
	const [first, second] = list;
	if (first === undefined || second === undefined) throw new Error('expected at least two elements');
	return [first, second];
}
