import type { ComponentFixture } from '@angular/core/testing';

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

export function hiddenInputs(): HTMLInputElement[] {
	return Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
}
