import type { Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

export async function mount<Host>(
	component: Type<Host>,
	configure: (host: Host) => void = () => undefined,
): Promise<ComponentFixture<Host>> {
	const fixture = TestBed.createComponent(component);
	configure(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

export function get(testId: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
	if (element === null) throw new Error(`no element with data-testid ${testId}`);
	return element;
}

export function find(testId: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
}

export function tabs(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
}

export function panels(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
}

export function selected(): (string | null)[] {
	return tabs().map((tab) => tab.getAttribute('aria-selected'));
}

export function tabIndexes(): (string | null)[] {
	return tabs().map((tab) => tab.getAttribute('tabindex'));
}

export async function click(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
	element.click();
	await settle(fixture);
}

export async function focus(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
	element.focus();
	await settle(fixture);
}

export async function press(
	fixture: ComponentFixture<unknown>,
	key: string,
	init: KeyboardEventInit = {},
): Promise<boolean> {
	const target = document.activeElement ?? document.body;
	const allowed = target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
	await settle(fixture);
	return allowed;
}
