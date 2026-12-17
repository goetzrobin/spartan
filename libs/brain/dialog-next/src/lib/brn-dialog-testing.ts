import {
	ApplicationRef,
	type DestroyRef,
	type EnvironmentProviders,
	NgZone,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { brnMs, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';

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

type TestWait = Exclude<BrnTimeCommand<null>, { readonly type: 'after-animations' }>;

const whileTheTestRuns: DestroyRef = { destroyed: false, onDestroy: () => () => undefined };

function after(command: TestWait): Promise<void> {
	return new Promise<void>((resolve) => {
		const executor = new BrnTimeExecutor<TestWait>({
			destroyRef: whileTheTestRuns,
			zone: new NgZone({}),
			finished: (ended) => {
				switch (ended.outcome) {
					case 'completed':
					case 'refused': {
						resolve();
						return;
					}
				}
			},
		});
		executor.run(command);
	});
}

export const frame = () => after({ type: 'after-frame', token: null });

export const wait = (ms: number) => after({ type: 'after-delay', delay: brnMs(ms), token: null });

export async function settle(fixture?: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture?.detectChanges();
		await TestBed.inject(ApplicationRef).whenStable();
		await frame();
	}
}
