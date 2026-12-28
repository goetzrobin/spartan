import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<button brnButton data-testid="plain">Plain</button>
			<button brnButton type="submit" data-testid="submit">Submit</button>
		</form>
	`,
})
class FormHost {
	public submits = 0;

	public submitted(event: Event): void {
		event.preventDefault();
		this.submits++;
	}
}

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton disabled focusableWhenDisabled (pointerdown)="pointerDowns = pointerDowns + 1">Save</button>
		<button type="button">Next</button>
	`,
})
class FocusableHost {
	public pointerDowns = 0;
}

describe('BrnButton, Angular traces', () => {
	it('defaults the type of a native button to button and keeps the type of the app [ng-btn-8]', async () => {
		const { fixture } = await render(FormHost);
		const plain = screen.getByTestId('plain');
		expect(plain).toHaveAttribute('type', 'button');
		await userEvent.click(plain);
		expect(fixture.componentInstance.submits).toBe(0);

		const submit = screen.getByTestId('submit');
		expect(submit).toHaveAttribute('type', 'submit');
		await userEvent.click(submit);
		expect(fixture.componentInstance.submits).toBe(1);
	});

	it('keeps the link semantics of an anchor unless nativeButton is false [ng-btn-9]', async () => {
		await render(
			`<a brnButton href="#one" data-testid="link">Link</a>
			<a brnButton href="#two" [nativeButton]="false" data-testid="custom">Custom</a>`,
			{ imports: [BrnButton] },
		);
		const link = screen.getByTestId('link');
		expect(link).not.toHaveAttribute('role');
		expect(link).not.toHaveAttribute('type');
		expect(link).not.toHaveAttribute('tabindex');
		const custom = screen.getByTestId('custom');
		expect(custom).toHaveAttribute('role', 'button');
		expect(custom).toHaveAttribute('tabindex', '0');
		expect(custom).not.toHaveAttribute('type');
	});

	it('gives a native button the type button with nativeButton false too', async () => {
		await render(
			`<button brnButton [nativeButton]="false">Plain</button>
			<button brnButton [nativeButton]="false" type="submit">Submit</button>`,
			{ imports: [BrnButton] },
		);

		expect(screen.getByText('Plain')).toHaveAttribute('type', 'button');
		expect(screen.getByText('Submit')).toHaveAttribute('type', 'submit');
	});

	it('lets Tab leave a focusable-when-disabled button [ng-btn-10]', async () => {
		await render(FocusableHost);
		await userEvent.keyboard('{Tab}');
		expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
	});

	it('leaves pointerdown to the listeners of a blocked button, and only cancels its default [ng-btn-11]', async () => {
		const { fixture } = await render(FocusableHost);
		const button = screen.getByRole('button', { name: 'Save' });
		const ancestor: Event[] = [];
		const listener = (event: Event) => ancestor.push(event);
		document.addEventListener('pointerdown', listener);
		onTestFinished(() => document.removeEventListener('pointerdown', listener));

		await userEvent.click(button, { force: true });

		expect(fixture.componentInstance.pointerDowns).toBe(1);
		expect(ancestor.map((event) => event.defaultPrevented)).toEqual([true]);
	});

	it('has neither data-hover nor data-press during a real hover and press', async () => {
		await render(`<button brnButton>Save</button>`, { imports: [BrnButton] });
		const button = screen.getByRole('button', { name: 'Save' });
		const seen: string[] = [];
		for (const type of ['pointerenter', 'pointerdown', 'pointerup']) {
			button.addEventListener(type, (event) => {
				if (event.isTrusted) seen.push(type);
			});
		}
		const changed: (string | null)[] = [];
		const observer = new MutationObserver((records) => {
			changed.push(...records.map((record) => record.attributeName));
		});
		observer.observe(button, { attributes: true });
		onTestFinished(() => observer.disconnect());

		await userEvent.hover(button);
		expect(button.matches(':hover')).toBe(true);
		await userEvent.click(button);
		await vi.waitFor(() => expect(seen).toEqual(['pointerenter', 'pointerdown', 'pointerup']));
		await new Promise((resolve) => requestAnimationFrame(resolve));

		expect(changed).not.toContain('data-hover');
		expect(changed).not.toContain('data-press');
		expect(button).not.toHaveAttribute('data-hover');
		expect(button).not.toHaveAttribute('data-press');
	});

	it('takes a tabindex from the template [ng-btn-12]', async () => {
		await render(
			`<button brnButton tabindex="-1">Native</button><span brnButton [nativeButton]="false" tabindex="2">Span</span>`,
			{ imports: [BrnButton] },
		);
		expect(screen.getByRole('button', { name: 'Native' })).toHaveAttribute('tabindex', '-1');
		expect(screen.getByRole('button', { name: 'Span' })).toHaveAttribute('tabindex', '2');
	});
});
