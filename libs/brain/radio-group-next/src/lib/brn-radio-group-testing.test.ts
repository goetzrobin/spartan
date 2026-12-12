import { screen } from '@testing-library/angular';
import { BrnRadioGroupImports } from '../index';

export const imports = [...BrnRadioGroupImports];

export function group(): HTMLElement {
	return screen.getByRole('radiogroup');
}

export function radios(): HTMLElement[] {
	return screen.getAllByRole('radio');
}

export function inputOf(radio: HTMLElement): HTMLInputElement {
	const input = radio.parentElement?.querySelector<HTMLInputElement>('input[type="radio"]');
	if (!input) throw new Error('the radio has no hidden input');
	return input;
}

export function tabIndexes(): number[] {
	return radios().map((radio) => radio.tabIndex);
}

export function checked(): string[] {
	return radios().map((radio) => radio.getAttribute('aria-checked') ?? '');
}

export function frame(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			setTimeout(resolve);
		});
	});
}

const MOTION_GUARD = 'transition: none !important';

export function allowMotion(css: string): () => void {
	const guards = Array.from(document.head.querySelectorAll('style')).filter((style) =>
		(style.textContent ?? '').includes(MOTION_GUARD),
	);
	for (const guard of guards) guard.disabled = true;
	const style = document.createElement('style');
	style.textContent = css;
	document.head.append(style);
	return () => {
		style.remove();
		for (const guard of guards) guard.disabled = false;
	};
}
