import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';
import { ToastTestList, useToastClock } from './brn-toast-testing.test';

type ViewportFocus = 'none' | 'redirect' | 'close';

@Component({
	imports: [BrnToastImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="origin" #origin>origin</button>
		<div brnToastProvider #provider="brnToastProvider">
			<div
				brnToastViewport
				data-testid="viewport"
				style="position: fixed; top: 100px; left: 100px; width: 320px"
				(focus)="viewportFocused(origin, provider)"
			>
				<brn-toast-test-list [provider]="provider" />
			</div>
		</div>
	`,
})
class ViewportHoverHost {
	public readonly onFocus = signal<ViewportFocus>('none');

	protected viewportFocused(origin: HTMLElement, provider: BrnToastProvider): void {
		switch (this.onFocus()) {
			case 'none': {
				return;
			}
			case 'redirect': {
				origin.focus();
				return;
			}
			case 'close': {
				provider.close();
				return;
			}
		}
	}
}

interface HoverTest {
	readonly fixture: ComponentFixture<ViewportHoverHost>;
	readonly provider: BrnToastProvider;
	readonly origin: HTMLElement;
	readonly viewport: HTMLElement;
	roots(): HTMLElement[];
	button(name: string, index?: number): HTMLElement;
	settle(): Promise<void>;
	tick(ms: number): Promise<void>;
}

async function render(onFocus: ViewportFocus = 'none'): Promise<HoverTest> {
	const fixture = TestBed.createComponent(ViewportHoverHost);
	fixture.componentInstance.onFocus.set(onFocus);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const get = (selector: string) => {
		const found = element.querySelector<HTMLElement>(selector);
		if (found === null) throw new Error(`no ${selector}`);
		return found;
	};
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	return {
		fixture,
		provider: fixture.debugElement
			.query((debug) => debug.attributes['brnToastProvider'] !== undefined)
			.injector.get(BrnToastProvider),
		origin: get('[data-testid="origin"]'),
		viewport: get('[data-testid="viewport"]'),
		roots: () => [...element.querySelectorAll<HTMLElement>('[data-testid="root"]')],
		button: (selector, index = 0) => {
			const found = element.querySelectorAll<HTMLElement>(selector)[index];
			if (found === undefined) throw new Error(`no ${selector}`);
			return found;
		},
		settle,
		tick: async (ms) => {
			await vi.advanceTimersByTimeAsync(ms);
			await settle();
		},
	};
}

function mouse(target: HTMLElement, type: 'mouseenter' | 'mouseleave'): void {
	target.dispatchEvent(new MouseEvent(type));
}

function f6(target: HTMLElement): void {
	target.dispatchEvent(new KeyboardEvent('keydown', { key: 'F6', bubbles: true, cancelable: true }));
}

describe('BrnToast viewport hover and focus', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(async () => {
		vi.useRealTimers();
		await userEvent.unhover(document.body);
	});

	it('removes expanded on mouseleave when focus-visible not inside [toast-198]', async () => {
		const test = await render();
		test.provider.add({ title: 'title' });
		await test.settle();
		mouse(test.viewport, 'mouseenter');
		await test.settle();
		expect(test.viewport).toHaveAttribute('data-expanded');

		mouse(test.viewport, 'mouseleave');
		await test.settle();
		expect(test.viewport).not.toHaveAttribute('data-expanded');
	});

	it('collapses when the pointer moves away after the hovered toast was closed [toast-199]', async () => {
		const test = await render();
		test.provider.add({ title: 'first' });
		test.provider.add({ title: 'second' });
		await test.tick(20);
		const [hoveredRoot] = test.roots();
		if (hoveredRoot === undefined) throw new Error('no root');
		await userEvent.hover(hoveredRoot);
		await test.settle();
		expect(test.viewport).toHaveAttribute('data-expanded');

		const close = hoveredRoot.querySelector<HTMLElement>('[aria-label="close-press"]');
		if (close === null) throw new Error('no close button');
		await userEvent.click(close);
		await test.tick(20);
		expect(test.roots()).toHaveLength(1);

		await userEvent.hover(test.origin);
		await test.settle();
		expect(test.viewport).not.toHaveAttribute('data-expanded');
	});

	it('keeps expanded on mouseleave when focus-visible is inside [toast-200]', async () => {
		const test = await render();
		test.provider.add({ title: 'title' });
		await test.settle();
		await userEvent.keyboard('{F6}');
		await userEvent.tab();
		await test.settle();

		mouse(test.viewport, 'mouseenter');
		await test.settle();
		expect(test.viewport).toHaveAttribute('data-expanded');
		mouse(test.viewport, 'mouseleave');
		await test.settle();
		expect(test.viewport).toHaveAttribute('data-expanded');
	});

	it('runs timers when onFocus redirects focus outside the viewport [toast-207]', async () => {
		const test = await render('redirect');
		test.provider.add({ title: 'title' });
		test.origin.focus();
		await test.settle();
		expect(test.origin).toHaveFocus();
		expect(test.roots()).toHaveLength(1);

		f6(test.origin);
		await test.settle();
		expect(test.origin).toHaveFocus();
		expect(test.viewport).not.toHaveAttribute('data-expanded');
		await test.tick(5001);
		await test.tick(20);
		expect(test.roots()).toHaveLength(0);
	});

	it('runs new toast timers after onFocus closes the last toast [toast-208]', async () => {
		const test = await render('close');
		test.provider.add({ title: 'first' });
		test.origin.focus();
		await test.settle();
		expect(test.origin).toHaveFocus();
		expect(test.roots()).toHaveLength(1);

		f6(test.origin);
		await test.tick(100);
		expect(test.origin).toHaveFocus();
		expect(test.roots()).toHaveLength(0);

		test.provider.add({ title: 'second' });
		await test.settle();
		expect(test.viewport).not.toHaveAttribute('data-expanded');
		mouse(test.viewport, 'mouseenter');
		await test.settle();
		expect(test.viewport).toHaveAttribute('data-expanded');
		await test.tick(5001);
		expect(test.roots()).toHaveLength(1);
		mouse(test.viewport, 'mouseleave');
		await test.tick(5001);
		await test.tick(20);
		expect(test.roots()).toHaveLength(0);
	});

	for (const remaining of ['hovering', 'focused'] as const) {
		it(`keeps timers paused while still ${remaining} after the other interaction ends [toast-209]`, async () => {
			const test = await render();
			test.origin.focus();
			test.provider.add({ title: 'title' });
			await test.tick(1000);
			f6(test.origin);
			await test.settle();
			const action = test.button('[data-testid="action"]');
			action.focus({ focusVisible: true } as FocusOptions);
			await test.settle();
			expect(action).toHaveFocus();
			mouse(test.viewport, 'mouseenter');
			if (remaining === 'hovering') test.origin.focus();
			else mouse(test.viewport, 'mouseleave');
			await test.settle();
			expect(remaining === 'hovering' ? test.origin : action).toHaveFocus();
			await test.tick(5001);
			expect(test.roots()).toHaveLength(1);

			if (remaining === 'hovering') mouse(test.viewport, 'mouseleave');
			else test.origin.focus();
			await test.settle();
			expect(test.origin).toHaveFocus();
			await test.tick(3999);
			expect(test.roots().filter((root) => !root.hasAttribute('data-ending-style'))).toHaveLength(1);
			await test.tick(2);
			await test.tick(20);
			expect(test.roots()).toHaveLength(0);
		});
	}

	it('restores focus and resumes timers on shift+Tab out of the focused viewport [toast-210]', async () => {
		const test = await render();
		test.origin.focus();
		test.provider.add({ title: 'title' });
		await test.settle();
		f6(test.origin);
		await test.settle();
		expect(test.viewport).toHaveFocus();
		await test.tick(5001);
		expect(test.roots()).toHaveLength(1);

		test.viewport.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }),
		);
		await test.settle();
		expect(test.origin).toHaveFocus();
		await test.tick(5001);
		await test.tick(20);
		expect(test.roots()).toHaveLength(0);
	});

	it('keeps the viewport focused when Tab is pressed without shift [toast-211]', async () => {
		const test = await render();
		test.origin.focus();
		test.provider.add({ title: 'title' });
		await test.settle();
		f6(test.origin);
		await test.settle();
		test.viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
		await test.settle();
		expect(test.origin).not.toHaveFocus();
		await test.tick(5001);
		expect(test.roots()).toHaveLength(1);
	});
});
