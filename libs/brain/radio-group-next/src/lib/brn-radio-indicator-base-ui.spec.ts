import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { allowMotion, frame, imports } from './brn-radio-group-testing.test';

const ENDING_ANIMATION = `
	@keyframes test-anim { to { opacity: 0; } }
	.animation-test-indicator[data-ending-style] { animation: test-anim 20ms; }
`;
const TRANSITION = `
	.animation-test-indicator { transition: opacity 20ms; }
	.animation-test-indicator[data-starting-style],
	.animation-test-indicator[data-ending-style] { opacity: 0; }
`;

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup [value]="value()">
			<brn-radio value="a">
				@if (keepMounted()) {
					<span
						brnRadioIndicator
						class="animation-test-indicator"
						data-testid="indicator-a"
						(animationend)="ended.push('animation')"
						(transitionend)="ended.push('transition')"
					></span>
				} @else {
					<span
						*brnRadioIndicatorPresence
						brnRadioIndicator
						class="animation-test-indicator"
						data-testid="indicator-a"
						(animationend)="ended.push('animation')"
						(transitionend)="ended.push('transition')"
					></span>
				}
			</brn-radio>
			<brn-radio value="b">
				<span
					*brnRadioIndicatorPresence
					brnRadioIndicator
					class="animation-test-indicator"
					data-testid="indicator-b"
				></span>
			</brn-radio>
		</div>
	`,
})
class Indicators {
	public readonly value = signal('a');
	public readonly keepMounted = signal(false);
	public readonly ended: string[] = [];
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup [value]="value()">
			<brn-radio value="a">
				<ng-template brnRadioIndicatorPresence [brnRadioIndicatorPresenceKeepMounted]="keepMounted()">
					<span brnRadioIndicator data-testid="kept-a"></span>
				</ng-template>
			</brn-radio>
			<brn-radio value="b">
				<span *brnRadioIndicatorPresence="let _; keepMounted: true" brnRadioIndicator data-testid="kept-b"></span>
			</brn-radio>
		</div>
	`,
})
class KeptIndicators {
	public readonly value = signal('a');
	public readonly keepMounted = signal(true);
}

describe('BrnRadioIndicatorPresence keepMounted', () => {
	it('keeps the indicator of an unchecked radio in the DOM and marks it unchecked', async () => {
		const view = await render(KeptIndicators);
		const kept = screen.getByTestId('kept-b');
		expect(kept).toHaveAttribute('data-unchecked', '');
		view.fixture.componentInstance.value.set('b');
		await waitFor(() => {
			expect(screen.getByTestId('kept-a')).toHaveAttribute('data-unchecked', '');
		});
		expect(screen.getByTestId('kept-b')).toBe(kept);
		expect(kept).toHaveAttribute('data-checked', '');
	});

	it('removes the indicator of an unchecked radio when keepMounted is turned off, and brings it back', async () => {
		const view = await render(KeptIndicators);
		view.fixture.componentInstance.value.set('b');
		await waitFor(() => {
			expect(screen.getByTestId('kept-a')).toHaveAttribute('data-unchecked', '');
		});
		view.fixture.componentInstance.keepMounted.set(false);
		await waitFor(() => {
			expect(screen.queryByTestId('kept-a')).toBeNull();
		});
		view.fixture.componentInstance.keepMounted.set(true);
		await waitFor(() => {
			expect(screen.getByTestId('kept-a')).toBeInTheDocument();
		});
	});
});

describe('BrnRadioIndicator, Base UI RadioIndicator', () => {
	it('should remove the indicator when there is no exit animation defined [rdo-19]', async () => {
		const view = await render(Indicators);
		expect(screen.getByTestId('indicator-a')).not.toBeNull();
		expect(screen.queryByTestId('indicator-b')).toBeNull();
		view.fixture.componentInstance.value.set('b');
		view.detectChanges();
		await waitFor(() => {
			expect(screen.queryByTestId('indicator-a')).toBeNull();
		});
		expect(screen.getByTestId('indicator-b')).not.toBeNull();
	});

	it('should remove the indicator when the animation finishes [rdo-20]', async () => {
		const restore = allowMotion(ENDING_ANIMATION);
		const view = await render(Indicators, { detectChangesOnRender: false });
		view.fixture.componentInstance.keepMounted.set(true);
		view.detectChanges();
		const indicator = screen.getByTestId('indicator-a');
		view.fixture.componentInstance.value.set('b');
		view.detectChanges();
		expect(indicator).toHaveAttribute('data-ending-style', '');
		await waitFor(() => {
			expect(view.fixture.componentInstance.ended).toEqual(['animation']);
		});
		await waitFor(() => {
			expect(indicator).not.toHaveAttribute('data-ending-style');
		});
		expect(screen.getByTestId('indicator-a')).toBe(indicator);
		expect(indicator).toHaveAttribute('data-unchecked', '');
		restore();
	});

	it('triggers enter animation via data-starting-style when mounting [rdo-21]', async () => {
		const restore = allowMotion(TRANSITION);
		const view = await render(Indicators, { detectChangesOnRender: false });
		view.fixture.componentInstance.value.set('b');
		view.detectChanges();
		expect(screen.queryByTestId('indicator-a')).toBeNull();
		view.fixture.componentInstance.value.set('a');
		view.detectChanges();
		expect(screen.getByTestId('indicator-a')).toHaveAttribute('data-starting-style', '');
		await waitFor(() => {
			expect(view.fixture.componentInstance.ended).toEqual(['transition']);
		});
		expect(screen.getByTestId('indicator-a')).not.toHaveAttribute('data-starting-style');
		restore();
	});

	it('applies data-ending-style before unmount [rdo-22]', async () => {
		const restore = allowMotion(ENDING_ANIMATION);
		const view = await render(Indicators);
		expect(screen.getByTestId('indicator-a')).not.toBeNull();
		view.fixture.componentInstance.value.set('b');
		view.detectChanges();
		expect(screen.getByTestId('indicator-a')).toHaveAttribute('data-ending-style');
		expect(screen.getByTestId('indicator-a').getAnimations()).toHaveLength(1);
		await waitFor(() => {
			expect(screen.queryByTestId('indicator-a')).toBeNull();
		});
		restore();
	});

	it('shows an indicator that starts checked without a starting style [ng-rg-9]', async () => {
		await render(Indicators);
		expect(screen.getByTestId('indicator-a')).not.toHaveAttribute('data-starting-style');
		await frame();
		expect(screen.getByTestId('indicator-a')).not.toHaveAttribute('data-starting-style');
	});

	it('keeps the indicator when the radio is checked again before the exit animation ends [ng-rg-10]', async () => {
		const restore = allowMotion(ENDING_ANIMATION);
		const view = await render(Indicators);
		const indicator = screen.getByTestId('indicator-a');
		view.fixture.componentInstance.value.set('b');
		view.detectChanges();
		expect(indicator).toHaveAttribute('data-ending-style');
		view.fixture.componentInstance.value.set('a');
		view.detectChanges();
		expect(indicator).not.toHaveAttribute('data-ending-style');
		await new Promise((resolve) => setTimeout(resolve, 60));
		view.detectChanges();
		expect(screen.getByTestId('indicator-a')).toBe(indicator);
		restore();
	});

	it('a radio built from its parts reads checked and disabled from its root, with no inputs on the button', async () => {
		const view = await render(
			`<div brnRadioGroup [value]="value" [disabled]="disabled">
				<span brnRadioRoot value="a">
					<button brnRadioButton data-testid="a">
						<span *brnRadioIndicatorPresence brnRadioIndicator data-testid="dot-a"></span>
					</button>
				</span>
				<span brnRadioRoot value="b">
					<button brnRadioButton data-testid="b">
						<span *brnRadioIndicatorPresence brnRadioIndicator data-testid="dot-b"></span>
					</button>
				</span>
			</div>`,
			{ imports, componentProperties: { value: 'a', disabled: false } },
		);
		expect(screen.getByTestId('dot-a')).toBeInTheDocument();
		expect(screen.queryByTestId('dot-b')).toBeNull();
		expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '0');
		expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '-1');

		await view.rerender({ componentProperties: { value: 'b', disabled: false } });
		expect(screen.getByTestId('dot-b')).toBeInTheDocument();
		await waitFor(() => {
			expect(screen.queryByTestId('dot-a')).toBeNull();
		});
		await waitFor(() => {
			expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '0');
		});

		await view.rerender({ componentProperties: { value: 'b', disabled: true } });
		expect(screen.getByTestId('b')).toBeDisabled();
		expect(screen.getByTestId('dot-b')).toHaveAttribute('data-disabled', '');
	});
});
