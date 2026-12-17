import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports, BrnCheckboxIndicator } from '../index';
import { addStyles, allowMotion, settle } from './brn-checkbox-testing.test';

const imports = [...BrnCheckboxImports];

const EXIT_ANIMATION = `
	@keyframes test-anim { to { opacity: 0; } }
	.animation-test-indicator[data-ending-style] { animation: test-anim 50ms; }
`;

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="checked.set(!checked())">Flip</button>
		<brn-checkbox [checked]="checked()">
			<ng-template brnCheckboxIndicatorPresence [brnCheckboxIndicatorPresenceKeepMounted]="keepMounted()">
				<span
					brnCheckboxIndicator
					class="animation-test-indicator"
					data-testid="indicator"
					(animationend)="animationEnded()"
					(transitionend)="transitionEnded()"
				></span>
			</ng-template>
		</brn-checkbox>
	`,
})
class Flipped {
	public readonly checked = signal(true);
	public readonly keepMounted = signal(false);
	public readonly animationEnded = vi.fn();
	public readonly transitionEnded = vi.fn();
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="checked.set(false)">Uncheck</button>
		@for (index of indexes; track index) {
			<brn-checkbox [checked]="checked()">
				<span *brnCheckboxIndicatorPresence brnCheckboxIndicator [attr.data-testid]="'indicator-' + index"></span>
			</brn-checkbox>
		}
	`,
})
class Many {
	public readonly checked = signal(true);
	public readonly indexes = Array.from({ length: 10 }, (_, index) => index);
}

describe('BrnCheckboxIndicator, Base UI CheckboxIndicator', () => {
	it('throws a descriptive error when rendered outside the checkbox [cb-98]', async () => {
		await expect(render(`<span brnCheckboxIndicator></span>`, { imports: [BrnCheckboxIndicator] })).rejects.toThrow(
			'BrnCheckbox is missing. Checkbox parts must be placed within <brn-checkbox>.',
		);
	});

	it('throws a descriptive error when a presence is rendered outside the checkbox [cb-98]', async () => {
		await expect(render(`<span *brnCheckboxIndicatorPresence></span>`, { imports })).rejects.toThrow(
			'BrnCheckbox is missing. Checkbox parts must be placed within <brn-checkbox>.',
		);
	});

	it('should not render indicator by default [cb-99]', async () => {
		await render(
			`<brn-checkbox><span *brnCheckboxIndicatorPresence brnCheckboxIndicator data-testid="indicator"></span></brn-checkbox>`,
			{ imports },
		);
		expect(screen.queryByTestId('indicator')).toBe(null);
	});

	it('should render indicator when checked [cb-100]', async () => {
		await render(
			`<brn-checkbox [checked]="true"><span *brnCheckboxIndicatorPresence brnCheckboxIndicator data-testid="indicator"></span></brn-checkbox>`,
			{ imports },
		);
		const indicator = screen.getByTestId('indicator');
		expect(indicator).toHaveAttribute('data-checked', '');
		expect(indicator).not.toHaveAttribute('data-starting-style');
		expect(indicator).not.toHaveAttribute('data-ending-style');
	});

	it('renders the indicator when indeterminate and after a click [cb-100]', async () => {
		const view = await render(
			`<brn-checkbox [indeterminate]="mixed"><span *brnCheckboxIndicatorPresence brnCheckboxIndicator data-testid="indicator"></span></brn-checkbox>`,
			{ imports, componentProperties: { mixed: true } },
		);
		expect(screen.getByTestId('indicator')).toHaveAttribute('data-indeterminate', '');
		await view.rerender({ componentProperties: { mixed: false } });
		await settle(view.fixture);
		expect(screen.queryByTestId('indicator')).toBe(null);
		fireEvent.click(screen.getByRole('checkbox'));
		await settle(view.fixture);
		expect(screen.getByTestId('indicator')).toHaveAttribute('data-checked', '');
	});

	describe('prop: keepMounted', () => {
		it('should keep indicator mounted when unchecked [cb-101]', async () => {
			await render(
				`<brn-checkbox><ng-template brnCheckboxIndicatorPresence brnCheckboxIndicatorPresenceKeepMounted><span brnCheckboxIndicator data-testid="indicator"></span></ng-template></brn-checkbox>`,
				{ imports },
			);
			expect(screen.getByTestId('indicator')).toHaveAttribute('data-unchecked', '');
		});

		it('should keep indicator mounted when checked [cb-102]', async () => {
			await render(
				`<brn-checkbox [checked]="true"><ng-template brnCheckboxIndicatorPresence [brnCheckboxIndicatorPresenceKeepMounted]="true"><span brnCheckboxIndicator data-testid="indicator"></span></ng-template></brn-checkbox>`,
				{ imports },
			);
			expect(screen.getByTestId('indicator')).not.toBe(null);
		});

		it('should keep indicator mounted when indeterminate [cb-103]', async () => {
			await render(
				`<brn-checkbox indeterminate><ng-template brnCheckboxIndicatorPresence brnCheckboxIndicatorPresenceKeepMounted><span brnCheckboxIndicator data-testid="indicator"></span></ng-template></brn-checkbox>`,
				{ imports },
			);
			expect(screen.getByTestId('indicator')).not.toBe(null);
		});

		it('an indicator without a presence stays mounted [cb-101]', async () => {
			const view = await render(
				`<brn-checkbox defaultChecked><span brnCheckboxIndicator data-testid="indicator"></span></brn-checkbox>`,
				{ imports },
			);
			fireEvent.click(screen.getByRole('checkbox'));
			await settle(view.fixture);
			expect(screen.getByTestId('indicator')).toHaveAttribute('data-unchecked', '');
			expect(screen.getByTestId('indicator')).not.toHaveAttribute('data-ending-style');
		});

		it('mounts and unmounts a hidden indicator when keepMounted changes [cb-101]', async () => {
			const view = await render(Flipped);
			view.fixture.componentInstance.checked.set(false);
			await settle(view.fixture);
			expect(screen.queryByTestId('indicator')).toBe(null);
			view.fixture.componentInstance.keepMounted.set(true);
			await settle(view.fixture);
			expect(screen.getByTestId('indicator')).not.toBe(null);
			view.fixture.componentInstance.keepMounted.set(false);
			await settle(view.fixture);
			expect(screen.queryByTestId('indicator')).toBe(null);
		});
	});

	it('should remove the indicator when there is no exit animation defined [cb-104]', async () => {
		const view = await render(Flipped);
		expect(screen.getByTestId('indicator')).not.toBe(null);
		fireEvent.click(screen.getByText('Flip'));
		await vi.waitFor(() => {
			view.detectChanges();
			expect(screen.queryByTestId('indicator')).toBe(null);
		});
	});

	describe('animations', () => {
		let restore: (() => void)[] = [];

		afterEach(() => {
			for (const undo of restore) undo();
			restore = [];
		});

		it('should remove the indicator when the animation finishes [cb-105]', async () => {
			restore = [allowMotion(), addStyles(EXIT_ANIMATION)];
			const view = await render(Flipped);
			view.fixture.componentInstance.keepMounted.set(true);
			await settle(view.fixture);
			fireEvent.click(screen.getByText('Flip'));
			await vi.waitFor(() => {
				view.detectChanges();
				expect(view.fixture.componentInstance.animationEnded).toHaveBeenCalled();
			});
			await vi.waitFor(() => {
				view.detectChanges();
				expect(screen.getByTestId('indicator')).not.toHaveAttribute('data-ending-style');
			});
			expect(screen.getByTestId('indicator')).toHaveAttribute('data-unchecked', '');
		});

		it('triggers enter animation via data-starting-style when mounting [cb-106]', async () => {
			restore = [
				allowMotion(),
				addStyles(`
					.animation-test-indicator { transition: opacity 30ms; }
					.animation-test-indicator[data-starting-style],
					.animation-test-indicator[data-ending-style] { opacity: 0; }
				`),
			];
			const view = await render(Flipped);
			view.fixture.componentInstance.checked.set(false);
			await settle(view.fixture);
			expect(screen.queryByTestId('indicator')).toBe(null);
			const getAnimations = vi.spyOn(HTMLElement.prototype, 'getAnimations');
			restore.push(() => {
				getAnimations.mockRestore();
			});
			fireEvent.click(screen.getByText('Flip'));
			await vi.waitFor(() => {
				view.detectChanges();
				expect(view.fixture.componentInstance.transitionEnded).toHaveBeenCalled();
			});
			expect(screen.getByTestId('indicator')).not.toHaveAttribute('data-starting-style');
			expect(getAnimations).not.toHaveBeenCalled();
		});

		it('applies data-ending-style before unmount [cb-107]', async () => {
			restore = [allowMotion(), addStyles(EXIT_ANIMATION)];
			const view = await render(Flipped);
			expect(screen.getByTestId('indicator')).not.toBe(null);
			fireEvent.click(screen.getByText('Flip'));
			await vi.waitFor(() => {
				view.detectChanges();
				expect(screen.getByTestId('indicator')).toHaveAttribute('data-ending-style', '');
			});
			await vi.waitFor(() => {
				view.detectChanges();
				expect(screen.queryByTestId('indicator')).toBe(null);
			});
			expect(view.fixture.componentInstance.animationEnded).toHaveBeenCalled();
		});

		it('re-checking during the exit keeps the indicator and drops the ending style [cb-107]', async () => {
			restore = [allowMotion(), addStyles(EXIT_ANIMATION.replace('50ms', '400ms'))];
			const view = await render(Flipped);
			fireEvent.click(screen.getByText('Flip'));
			await vi.waitFor(() => {
				view.detectChanges();
				expect(screen.getByTestId('indicator')).toHaveAttribute('data-ending-style', '');
			});
			fireEvent.click(screen.getByText('Flip'));
			await vi.waitFor(() => {
				view.detectChanges();
				expect(screen.getByTestId('indicator')).not.toHaveAttribute('data-ending-style');
			});
			await settle(view.fixture);
			expect(screen.getByTestId('indicator')).toHaveAttribute('data-checked', '');
		});
	});

	it('removes every indicator when multiple checkboxes are unchecked [ng-cb-9]', async () => {
		const view = await render(Many);
		expect(document.querySelectorAll('[data-testid^="indicator-"]').length).toBe(10);
		fireEvent.click(screen.getByText('Uncheck'));
		await vi.waitFor(() => {
			view.detectChanges();
			expect(document.querySelectorAll('[data-testid^="indicator-"]').length).toBe(0);
		});
	});

	it('follows the group: a parent press and a value set from outside mount and unmount the indicators [ng-cb-27]', async () => {
		const view = await render(
			`<div brnCheckboxGroup [value]="value" (valueChange)="value = $event" [allValues]="['a', 'b']">
				<brn-checkbox parent><span *brnCheckboxIndicatorPresence brnCheckboxIndicator data-testid="tick-all"></span></brn-checkbox>
				<brn-checkbox value="a"><span *brnCheckboxIndicatorPresence brnCheckboxIndicator data-testid="tick-a"></span></brn-checkbox>
				<brn-checkbox value="b"><span *brnCheckboxIndicatorPresence brnCheckboxIndicator data-testid="tick-b"></span></brn-checkbox>
			</div>`,
			{ imports, componentProperties: { value: [] as readonly string[] } },
		);
		expect(document.querySelectorAll('[data-testid^="tick-"]').length).toBe(0);
		await view.rerender({ componentProperties: { value: ['a'] } });
		await settle(view.fixture);
		expect(screen.getByTestId('tick-a')).toHaveAttribute('data-checked', '');
		expect(screen.getByTestId('tick-all')).toHaveAttribute('data-indeterminate', '');
		expect(screen.queryByTestId('tick-b')).toBe(null);
		fireEvent.click(screen.getAllByRole('checkbox')[0] as HTMLElement);
		await settle(view.fixture);
		expect(screen.getByTestId('tick-b')).toHaveAttribute('data-checked', '');
		expect(screen.getByTestId('tick-all')).toHaveAttribute('data-checked', '');
		await view.rerender({ componentProperties: { value: [] } });
		await settle(view.fixture);
		expect(document.querySelectorAll('[data-testid^="tick-"]').length).toBe(0);
	});
});
