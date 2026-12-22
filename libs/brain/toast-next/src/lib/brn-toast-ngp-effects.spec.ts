import { Injector, effect, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { type ToastTest, renderToastHost } from './brn-toast-testing.test';

function titles(toast: ToastTest): (string | null | undefined)[] {
	return toast.allByTestId('title').map((title) => title.textContent);
}

async function tick(toast: ToastTest): Promise<void> {
	TestBed.tick();
	toast.fixture.detectChanges();
	await toast.fixture.whenStable();
}

describe('BrnToastProvider inside an effect, after the ng-primitives toast-update tests', () => {
	it('does not make an effect that calls update() follow the toasts [ngtoast-113]', async () => {
		const toast = await renderToastHost();
		const id = toast.provider.add({ title: 'Progress 0', timeout: 0 });
		await tick(toast);
		expect(titles(toast)).toEqual(['Progress 0']);
		const updateKey = () => toast.provider.toasts().find((shown) => shown.id === id)?.updateKey;

		const progress = signal(1);
		const runs: number[] = [];
		// effect: the trace is about an app calling update() in its own effect
		effect(
			() => {
				runs.push(progress());
				toast.provider.update(id, { title: `Progress ${progress()}` });
			},
			{ injector: TestBed.inject(Injector) },
		);
		await tick(toast);
		expect(runs).toEqual([1]);

		toast.provider.add({ title: 'Another toast', timeout: 0 });
		await tick(toast);
		expect(titles(toast)).toHaveLength(2);

		expect(runs).toEqual([1]);
		expect(updateKey()).toBe(1);

		progress.set(2);
		await tick(toast);
		expect(runs).toEqual([1, 2]);
		expect(titles(toast)).toContain('Progress 2');
	});

	it('does not make an effect that calls show() follow the context of the toast [ngtoast-114]', async () => {
		const toast = await renderToastHost();
		const ids: string[] = [];
		// effect: the trace is about an app calling add() in its own effect
		effect(
			() => {
				ids.push(toast.provider.add({ title: 'First', timeout: 0 }));
			},
			{ injector: TestBed.inject(Injector) },
		);
		await tick(toast);
		expect(titles(toast)).toEqual(['First']);

		toast.provider.update(ids[0] ?? '', { title: 'Second' });
		await tick(toast);

		expect(titles(toast)).toEqual(['Second']);
		expect(ids).toHaveLength(1);
	});

	it('does not make an effect that adds a toast follow the inputs of the provider', async () => {
		const toast = await renderToastHost();
		const ids: string[] = [];
		// effect: an app's own effect is what ran again when a provider input changed
		effect(
			() => {
				ids.push(toast.provider.add({ title: 'Once', timeout: 0 }));
			},
			{ injector: TestBed.inject(Injector) },
		);
		await tick(toast);
		expect(ids).toHaveLength(1);

		toast.fixture.componentInstance.limit.set(5);
		toast.fixture.componentInstance.timeout.set(9000);
		await tick(toast);
		await tick(toast);

		expect(ids).toHaveLength(1);
	});
});
