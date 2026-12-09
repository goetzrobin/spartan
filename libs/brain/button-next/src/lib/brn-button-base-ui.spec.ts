import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnButton } from './brn-button';

interface Calls {
	click: number;
	mousedown: number;
	pointerdown: number;
	keydown: number;
	mousemove: number;
}

function counter(): Calls {
	return { click: 0, mousedown: 0, pointerdown: 0, keydown: 0, mousemove: 0 };
}

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			brnButton
			[disabled]="disabled()"
			[focusableWhenDisabled]="focusable()"
			(click)="calls.click = calls.click + 1"
			(mousedown)="calls.mousedown = calls.mousedown + 1"
			(pointerdown)="calls.pointerdown = calls.pointerdown + 1"
			(keydown)="calls.keydown = calls.keydown + 1"
			(mousemove)="calls.mousemove = calls.mousemove + 1"
		>
			Save
		</button>
	`,
})
class NativeHost {
	public readonly disabled = signal(true);
	public readonly focusable = signal(false);
	public readonly calls = counter();
}

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span
			brnButton
			[nativeButton]="false"
			[disabled]="disabled()"
			[focusableWhenDisabled]="focusable()"
			(click)="calls.click = calls.click + 1"
			(mousedown)="calls.mousedown = calls.mousedown + 1"
			(pointerdown)="calls.pointerdown = calls.pointerdown + 1"
			(keydown)="calls.keydown = calls.keydown + 1"
		>
			Save
		</span>
	`,
})
class CustomHost {
	public readonly disabled = signal(true);
	public readonly focusable = signal(false);
	public readonly calls = counter();
}

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div (click)="ancestor = ancestor + 1">
			<span brnButton [nativeButton]="false" (click)="clicks.push($event)">Save</span>
		</div>
	`,
})
class ActivationHost {
	public readonly clicks: MouseEvent[] = [];
	public ancestor = 0;
	public captured = 0;
}

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton focusableWhenDisabled [disabled]="disabled()" (click)="clicked()">Save</button>
	`,
})
class BecomesDisabled {
	public readonly disabled = signal(false);
	public clicks = 0;

	public clicked(): void {
		this.clicks++;
		this.disabled.set(true);
	}
}

async function pressAll(): Promise<void> {
	await userEvent.keyboard('[Space]');
	await userEvent.keyboard('[Enter]');
}

describe('BrnButton, Base UI Button tests', () => {
	afterEach(() => {
		history.replaceState(null, '', location.pathname + location.search);
	});

	describe('prop: nativeButton', () => {
		it('custom link element: Space activates the link without scrolling the page [btn-2]', async () => {
			const clicks: Event[] = [];
			await render(`<a brnButton [nativeButton]="false" href="#target" (click)="clicked($event)">Go</a>`, {
				imports: [BrnButton],
				componentProperties: { clicked: (event: Event) => clicks.push(event) },
			});
			const link = screen.getByRole('button', { name: 'Go' });
			expect(link.tagName).toBe('A');

			await userEvent.keyboard('{Tab}');
			expect(link).toHaveFocus();

			expect(fireEvent.keyDown(link, { key: ' ' })).toBe(false);
			fireEvent.keyUp(link, { key: ' ' });

			expect(clicks).toHaveLength(1);
			await vi.waitFor(() => expect(window.location.hash).toBe('#target'));
		});

		it('custom element: applies button semantics and dispatches real clicks from keyboard activation [btn-3]', async () => {
			const { fixture } = await render(ActivationHost);
			const button = screen.getByRole('button', { name: 'Save' });
			const capture = () => fixture.componentInstance.captured++;
			button.addEventListener('click', capture, true);

			expect(button.tagName).toBe('SPAN');
			expect(button).toHaveAttribute('role', 'button');
			expect(button).toHaveAttribute('tabindex', '0');

			await userEvent.keyboard('{Tab}');
			expect(button).toHaveFocus();

			await userEvent.keyboard('[Enter]');
			await userEvent.keyboard('[Space]');

			const host = fixture.componentInstance;
			expect([host.captured, host.clicks.length, host.ancestor]).toEqual([2, 2, 2]);
		});

		it('custom element: keyboard activation clicks carry modifier key state [btn-4]', async () => {
			const { fixture } = await render(ActivationHost);
			const button = screen.getByRole('button', { name: 'Save' });

			await userEvent.keyboard('{Tab}');
			expect(button).toHaveFocus();

			await userEvent.keyboard('{Shift>}[Enter]{/Shift}');

			expect(fixture.componentInstance.clicks.map((event) => event.shiftKey)).toEqual([true]);
		});
	});

	describe('prop: disabled', () => {
		it('native button: uses the disabled attribute and is not focusable [btn-5]', async () => {
			const { fixture } = await render(NativeHost);
			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled', '');
			expect(button).not.toHaveAttribute('aria-disabled');

			await userEvent.keyboard('{Tab}');
			expect(button).not.toHaveFocus();

			await userEvent.click(button, { force: true });
			await pressAll();

			const calls = fixture.componentInstance.calls;
			expect([calls.click, calls.mousedown, calls.keydown]).toEqual([0, 0, 0]);
		});

		it('custom element: applies aria-disabled and is not focusable [btn-6]', async () => {
			const { fixture } = await render(CustomHost);
			const button = screen.getByRole('button');

			expect(button).not.toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled', '');
			expect(button).toHaveAttribute('aria-disabled', 'true');
			expect(button).toHaveAttribute('tabindex', '-1');

			await userEvent.keyboard('{Tab}');
			expect(button).not.toHaveFocus();

			await userEvent.click(button, { force: true });
			await pressAll();

			const calls = fixture.componentInstance.calls;
			expect([calls.click, calls.mousedown, calls.keydown]).toEqual([0, 0, 0]);
		});
	});

	describe('prop: focusableWhenDisabled', () => {
		it('native button: prevents interactions but remains focusable [btn-7]', async () => {
			const { fixture } = await render(NativeHost);
			fixture.componentInstance.focusable.set(true);
			fixture.detectChanges();
			const button = screen.getByRole('button');

			expect(button).not.toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled', '');
			expect(button).toHaveAttribute('aria-disabled', 'true');
			expect(button).toHaveAttribute('tabindex', '0');

			await userEvent.keyboard('{Tab}');
			expect(button).toHaveFocus();

			await userEvent.click(button, { force: true });
			await pressAll();

			const calls = fixture.componentInstance.calls;
			expect([calls.click, calls.mousedown, calls.keydown]).toEqual([0, 0, 0]);
		});

		it('native button: allows hover handlers while blocking activation [btn-8]', async () => {
			const { fixture } = await render(NativeHost);
			fixture.componentInstance.focusable.set(true);
			fixture.detectChanges();
			const button = screen.getByRole('button');

			expect(button).not.toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled', '');
			expect(button).toHaveAttribute('aria-disabled', 'true');

			await userEvent.hover(button, { force: true });
			expect(fixture.componentInstance.calls.mousemove).toBeGreaterThan(0);

			await userEvent.click(button, { force: true });
			expect(fixture.componentInstance.calls.click).toBe(0);
		});

		it('keeps focus and suppresses interactions after becoming disabled [btn-9]', async () => {
			const { fixture } = await render(BecomesDisabled);
			const button = screen.getByRole('button', { name: 'Save' });

			await userEvent.keyboard('{Tab}');
			expect(button).toHaveFocus();

			await userEvent.click(button);
			fixture.detectChanges();

			expect(fixture.componentInstance.clicks).toBe(1);
			expect(button).toHaveFocus();
			expect(button).toHaveAttribute('aria-disabled', 'true');

			await userEvent.click(button, { force: true });
			await userEvent.keyboard('[Enter]');
			await userEvent.keyboard('[Space]');

			expect(fixture.componentInstance.clicks).toBe(1);
			expect(button).toHaveFocus();
		});

		it('custom element: prevents interactions but remains focusable [btn-10]', async () => {
			const { fixture } = await render(CustomHost);
			fixture.componentInstance.focusable.set(true);
			fixture.detectChanges();
			const button = screen.getByRole('button');

			expect(button).not.toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled', '');
			expect(button).toHaveAttribute('aria-disabled', 'true');
			expect(button).toHaveAttribute('tabindex', '0');

			await userEvent.keyboard('{Tab}');
			expect(button).toHaveFocus();

			await userEvent.click(button, { force: true });
			await pressAll();

			const calls = fixture.componentInstance.calls;
			expect([calls.click, calls.mousedown, calls.keydown]).toEqual([0, 0, 0]);
		});
	});
});
