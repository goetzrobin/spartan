import type { ComponentFixture } from '@angular/core/testing';

export const PANEL_CONTENT = 'This is panel content';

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

export function one(selector: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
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

export function running(element: Element): Animation[] {
	return element.getAnimations().filter((animation) => animation.playState !== 'finished');
}
