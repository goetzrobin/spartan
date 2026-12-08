import {
	ApplicationRef,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';

export const brnDialogChangeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

export const backdrops = () => Array.from(document.querySelectorAll<HTMLElement>('[data-brn-popover-backdrop]'));

export const frame = () =>
	new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function settle(fixture?: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture?.detectChanges();
		await TestBed.inject(ApplicationRef).whenStable();
		await frame();
	}
}
