import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';
import { useToastClock } from './brn-toast-testing.test';

const FRAME = 20;

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport style="position: fixed; top: 0; left: 0; width: 320px">
				@if (shown()) {
					@if (byIndex()) {
						@for (toast of provider.toasts(); track $index) {
							<div
								brnToastRoot
								class="lifecycle-toast"
								[toast]="toast"
								swipeDirection="right"
								[attr.data-testid]="'root-' + $index"
							>
								<h2 brnToastTitle>{{ toast.content.title }}</h2>
							</div>
						}
					} @else {
						@for (toast of provider.toasts(); track toast.id) {
							<div brnToastRoot class="lifecycle-toast" [toast]="toast" [attr.data-testid]="'toast-' + toast.id">
								<div brnToastContent [attr.data-testid]="'content-' + toast.id">
									<h2 brnToastTitle>
										{{ longTitle() ? 'This title is much longer than before' : toast.content.title }}
									</h2>
								</div>
							</div>
						}
					}
				}
			</div>
		</div>
	`,
})
class RootLifecycleHost {
	public readonly shown = signal(true);
	public readonly byIndex = signal(false);
	public readonly longTitle = signal(false);
}

interface LifecycleTest {
	readonly fixture: ComponentFixture<RootLifecycleHost>;
	readonly provider: BrnToastProvider;
	get(testId: string): HTMLElement;
	query(testId: string): HTMLElement | null;
	settle(): Promise<void>;
	tick(ms: number): Promise<void>;
	press(keys: string): Promise<void>;
}

async function render(byIndex = false): Promise<LifecycleTest> {
	const fixture = TestBed.createComponent(RootLifecycleHost);
	fixture.componentInstance.byIndex.set(byIndex);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const provider = fixture.debugElement
		.query((debug) => debug.attributes['brnToastProvider'] !== undefined)
		.injector.get(BrnToastProvider);
	const query = (testId: string) => element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	return {
		fixture,
		provider,
		query,
		get: (testId) => {
			const found = query(testId);
			if (found === null) throw new Error(`no ${testId}`);
			return found;
		},
		settle,
		tick: async (ms) => {
			await vi.advanceTimersByTimeAsync(ms);
			await settle();
		},
		press: async (keys) => {
			await userEvent.keyboard(keys);
			await settle();
		},
	};
}

function pointer(element: Element, type: string, x: number): void {
	element.dispatchEvent(
		new PointerEvent(type, { clientX: x, clientY: 100, button: 0, pointerId: 1, bubbles: true, cancelable: true }),
	);
}

function height(element: HTMLElement): string {
	return element.style.getPropertyValue('--toast-height');
}

const TRANSITION = `
	.lifecycle-toast {
		display: block;
		width: 30px;
		opacity: 1;
		transition: opacity 10s;
	}
	.lifecycle-toast[data-ending-style] {
		opacity: 0;
	}
`;

describe('BrnToast root lifecycle', () => {
	const style = document.createElement('style');
	style.textContent = TRANSITION;

	beforeEach(() => {
		document.head.append(style);
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
		style.remove();
	});

	it('recalculates height when content mutates [toast-51]', async () => {
		const test = await render();
		const id = test.provider.add({ id: 'resizable-toast', title: 'Loading', timeout: 0 });
		await test.tick(FRAME);
		const toastRoot = test.get('toast-resizable-toast');
		expect(height(toastRoot)).not.toBe('');
		const initialHeight = parseInt(height(toastRoot), 10);

		test.provider.update(id, { title: 'This content is longer than before and should cause the height to increase' });
		await test.tick(FRAME);
		expect(parseInt(height(toastRoot), 10)).toBeGreaterThan(initialHeight);
	});

	it('clears the starting state and restores the height when re-adding an ending toast [toast-52]', async () => {
		const test = await render(true);
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.tick(FRAME);
		const toastRoot = test.get('root-0');
		expect(toastRoot).not.toHaveAttribute('data-starting-style');
		const initialHeight = height(toastRoot);
		expect(initialHeight).not.toBe('');

		test.provider.close('save');
		await test.settle();
		expect(toastRoot).toHaveAttribute('data-ending-style');
		expect(height(toastRoot)).toBe('');

		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.settle();
		expect(test.get('root-0')).toBe(toastRoot);
		await test.tick(FRAME);
		expect(toastRoot).not.toHaveAttribute('data-starting-style');
		expect(height(toastRoot)).toBe(initialHeight);
	});

	it('registers an active toast after its root remounts [toast-53]', async () => {
		const test = await render();
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.tick(FRAME);
		const initialRoot = test.get('toast-save');
		expect(initialRoot).not.toHaveAttribute('data-starting-style');
		const initialHeight = parseInt(height(initialRoot), 10);

		test.fixture.componentInstance.shown.set(false);
		await test.settle();
		expect(test.query('toast-save')).toBe(null);

		test.fixture.componentInstance.longTitle.set(true);
		test.fixture.componentInstance.shown.set(true);
		await test.tick(FRAME);
		const remountedRoot = test.get('toast-save');
		expect(remountedRoot).not.toBe(initialRoot);
		expect(parseInt(height(remountedRoot), 10)).toBeGreaterThan(initialHeight);

		await test.press('{F6}');
		await test.press('{Tab}');
		expect(remountedRoot).toHaveFocus();
	});

	it('keeps stacking intact when re-adding an ending toast among other toasts [toast-54]', async () => {
		const test = await render();
		test.provider.add({ id: 't1', title: 'One', timeout: 0 });
		await test.tick(FRAME);
		test.provider.add({ id: 't2', title: 'Two', timeout: 0 });
		await test.tick(FRAME);
		test.provider.close('t1');
		await test.settle();
		const toast1 = test.get('toast-t1');
		expect(toast1).toHaveAttribute('data-ending-style');

		test.provider.add({ id: 't1', title: 'One', timeout: 0 });
		await test.tick(FRAME);
		expect(toast1).not.toHaveAttribute('data-starting-style');
		expect(height(toast1)).not.toBe('');
		expect(toast1.style.getPropertyValue('--toast-index')).toBe('0');
		expect(test.get('content-t1')).not.toHaveAttribute('data-behind');

		const toast2 = test.get('toast-t2');
		expect(toast2).not.toHaveAttribute('data-ending-style');
		expect(toast2.style.getPropertyValue('--toast-index')).toBe('1');
		expect(test.get('content-t2')).toHaveAttribute('data-behind');
	});

	it('clears swipe state when a retained root is reused for another toast [toast-56]', async () => {
		const test = await render(true);
		for (let index = 0; index < 3; index++) {
			test.provider.add({ title: 'Saved', timeout: 0 });
			await test.tick(FRAME);
		}
		const swipedRoot = test.get('root-1');
		pointer(swipedRoot, 'pointerdown', 100);
		pointer(swipedRoot, 'pointermove', 101);
		pointer(swipedRoot, 'pointermove', 160);
		pointer(swipedRoot, 'pointerup', 160);
		await test.settle();
		expect(swipedRoot).toHaveAttribute('data-swipe-direction', 'right');

		test.provider.add({ title: 'Saved', timeout: 0 });
		await test.settle();
		expect(test.get('root-1')).toBe(swipedRoot);
		await test.tick(FRAME);
		expect(swipedRoot).not.toHaveAttribute('data-swipe-direction');
		expect(swipedRoot).not.toHaveAttribute('data-ending-style');
		expect(swipedRoot.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
		expect(swipedRoot.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
	});

	it('moves focus to the next toast when closing in an index-keyed list [toast-57]', async () => {
		const test = await render(true);
		for (let index = 0; index < 3; index++) {
			test.provider.add({ title: 'Saved', timeout: 0 });
			await test.tick(FRAME);
		}
		await test.press('{F6}');
		await test.press('{Tab}');
		expect(test.get('root-0')).toHaveFocus();

		await test.press('{Escape}');
		await test.tick(FRAME);
		expect(test.get('root-1')).toHaveFocus();
	});

	it('ignores Escape when focus is in portaled content [toast-59]', async () => {
		const test = await render();
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.tick(FRAME);
		const toastRoot = test.get('toast-save');
		const portaled = document.createElement('button');
		portaled.textContent = 'portaled';
		document.body.append(portaled);
		try {
			portaled.focus();
			toastRoot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			await test.tick(FRAME);
			expect(test.query('toast-save')).not.toBe(null);
			expect(toastRoot).not.toHaveAttribute('data-ending-style');
		} finally {
			portaled.remove();
		}
	});

	it('keeps the DOM index while a toast animates out [toast-39]', async () => {
		const test = await render();
		test.provider.add({ id: 'oldest', title: 'oldest', timeout: 0 });
		await test.tick(FRAME);
		test.provider.add({ id: 'newest', title: 'newest', timeout: 0 });
		await test.tick(FRAME);
		const newest = test.get('toast-newest');
		const oldest = test.get('toast-oldest');
		expect(newest.style.getPropertyValue('--toast-index')).toBe('0');
		expect(oldest.style.getPropertyValue('--toast-index')).toBe('1');

		test.provider.close('newest');
		await test.settle();

		expect(newest.style.getPropertyValue('--toast-index')).toBe('0');
		expect(oldest.style.getPropertyValue('--toast-index')).toBe('0');
	});
});
