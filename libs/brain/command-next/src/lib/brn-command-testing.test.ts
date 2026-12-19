import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';

export function all(selector: string): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>(selector));
}

export function one(selector: string): HTMLElement {
	const found = document.querySelector<HTMLElement>(selector);
	if (found === null) throw new Error(`no element matches ${selector}`);
	return found;
}

export function shown(selector: string): HTMLElement[] {
	return all(selector).filter((element) => element.checkVisibility());
}

export function selected(): HTMLElement | null {
	return shown('[brnCommandItem][aria-selected="true"]')[0] ?? null;
}

export function input(): HTMLInputElement {
	return one('input[brnCommandInput]') as HTMLInputElement;
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
	}
}

export async function type(fixture: ComponentFixture<unknown>, text: string): Promise<void> {
	await userEvent.type(input(), text);
	await settle(fixture);
}

export async function press(fixture: ComponentFixture<unknown>, keys: string): Promise<void> {
	input().focus();
	await userEvent.keyboard(keys);
	await settle(fixture);
}
