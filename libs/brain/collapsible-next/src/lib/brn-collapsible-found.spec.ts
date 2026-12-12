import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCollapsibleImports } from '../index';
import {
	addStyles,
	allowMotion,
	fireBeforeMatch,
	frame,
	PANEL_CONTENT,
	running,
	settle,
} from './brn-collapsible-testing.test';
import type { BrnCollapsibleChangeDetails } from './brn-collapsible-token';

const imports = [...BrnCollapsibleImports];

const TRANSITION = `
	.transition-test-panel {
		overflow: hidden;
		height: var(--collapsible-panel-height);
		transition-property: height;
		transition-duration: 999ms;
		transition-timing-function: linear;
	}
	.transition-test-panel[data-starting-style],
	.transition-test-panel[data-ending-style] {
		height: 0;
	}
`;
const KEYFRAMES = `
	@keyframes panel-slide-down {
		from { height: 0; }
		to { height: var(--collapsible-panel-height); }
	}
	@keyframes panel-slide-up {
		from { height: var(--collapsible-panel-height); }
		to { height: 0; }
	}
	.animation-test-panel { overflow: hidden; animation-duration: 123ms; }
	.animation-test-panel[data-open] { animation-name: panel-slide-down; }
	.animation-test-panel[data-closed] { animation-name: panel-slide-up; }
`;
const INLINE = `<div brnCollapsibleContent hiddenUntilFound class="transition-test-panel" data-testid="panel"
	style="transition-duration: 123ms">${PANEL_CONTENT}</div>`;

async function setup(root: string, panel: string, css: string, properties: Record<string, unknown> = {}) {
	const cleanup = [allowMotion(), addStyles(css)];
	const view = await render(
		`<brn-collapsible ${root}>
			<button brnCollapsibleTrigger>Trigger</button>
			${panel}
		</brn-collapsible>`,
		{ imports, componentProperties: properties },
	);
	view.fixture.detectChanges();
	return {
		view,
		user: userEvent.setup(),
		trigger: screen.getByRole('button', { name: 'Trigger' }),
		panel: screen.getByTestId('panel'),
		restore: () => {
			for (const undo of cleanup) undo();
		},
	};
}

async function frames(count: number): Promise<void> {
	for (let passed = 0; passed < count; passed++) await frame();
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible [expanded]="expanded()" (expandedChangeDetails)="changed($event)">
			<button brnCollapsibleTrigger>Trigger</button>
			<div
				brnCollapsibleContent
				hiddenUntilFound
				[class]="panelClass"
				data-testid="panel"
				[style.transition-duration]="duration"
			>
				This is panel content
			</div>
		</brn-collapsible>
		<button (click)="renders.set(renders() + 1)">Rerender {{ renders() }}</button>
	`,
})
class IgnoresReveals {
	public readonly expanded = signal(false);
	public readonly renders = signal(0);
	public panelClass = 'transition-test-panel';
	public duration: string | null = '123ms';

	public changed(details: BrnCollapsibleChangeDetails): void {
		if (details.reason !== 'none') this.expanded.set(details.expanded);
	}
}

describe('BrnCollapsibleContent hiddenUntilFound', () => {
	const restores: (() => void)[] = [];
	afterEach(() => {
		for (const restore of restores.splice(0)) restore();
	});

	describe('interrupted beforematch opens', () => {
		it('keeps the temporary zero animation duration until the panel closes [col-26]', async () => {
			const { panel, trigger, user, restore } = await setup(
				'',
				`<div brnCollapsibleContent hiddenUntilFound class="animation-test-panel" data-testid="panel">
					${PANEL_CONTENT}
				</div>`,
				KEYFRAMES,
			);
			restores.push(restore);
			fireBeforeMatch(panel);
			await waitFor(() => expect(panel).toHaveAttribute('data-open'));
			await frames(2);
			expect(getComputedStyle(panel).animationDuration).toBe('0s');

			await user.click(trigger);
			await waitFor(() => {
				expect({ closed: panel.hasAttribute('data-closed'), animations: panel.getAnimations().length }).toEqual({
					closed: true,
					animations: 1,
				});
			});
			expect(getComputedStyle(panel).animationDuration).toBe('0.123s');
		});

		it('restores the transition duration before the first close after a beforematch open [col-27]', async () => {
			const { panel, trigger, user, restore } = await setup('', INLINE, TRANSITION);
			restores.push(restore);
			fireBeforeMatch(panel);
			await waitFor(() => expect(panel).toHaveAttribute('data-open'));
			await frames(2);
			expect(getComputedStyle(panel).transitionDuration).toBe('0s');

			await user.click(trigger);
			await waitFor(() => {
				expect({
					endingStyle: panel.hasAttribute('data-ending-style'),
					transitionDuration: panel.style.transitionDuration,
					animations: panel.getAnimations().length,
				}).toEqual({ endingStyle: true, transitionDuration: '123ms', animations: 1 });
			});
		});

		it('does not suppress a later animated open after a no-motion beforematch open [col-28]', async () => {
			const { panel, trigger, user, view, restore } = await setup(
				'',
				`<div brnCollapsibleContent hiddenUntilFound [class]="panelClass" data-testid="panel"
					[style.transition-duration]="duration">${PANEL_CONTENT}</div>`,
				TRANSITION,
				{ panelClass: '', duration: null },
			);
			restores.push(restore);
			fireBeforeMatch(panel);
			await waitFor(() => expect(panel).toHaveAttribute('data-open'));

			await user.click(trigger);
			await waitFor(() => expect(panel).toHaveAttribute('data-closed'));
			await settle(view.fixture);

			await view.rerender({
				componentProperties: { panelClass: 'transition-test-panel', duration: '123ms' },
				partialUpdate: true,
			});
			fireEvent.click(trigger);
			expect(panel).toHaveAttribute('data-open');
			expect(panel).toHaveAttribute('data-starting-style');
			expect(panel.style.transitionDuration).toBe('123ms');
		});

		it('restores the inline transition duration when an instant open is interrupted [col-29]', async () => {
			const { panel, trigger, view, restore } = await setup('', INLINE, TRANSITION);
			restores.push(restore);
			fireBeforeMatch(panel);
			view.fixture.detectChanges();
			expect(panel.style.transitionDuration).toBe('0s');

			fireEvent.click(trigger);
			expect(panel.style.transitionDuration).toBe('123ms');
			fireEvent.click(trigger);
			await waitFor(() => {
				expect({ open: panel.hasAttribute('data-open'), transitionDuration: panel.style.transitionDuration }).toEqual({
					open: true,
					transitionDuration: '123ms',
				});
			});
		});

		it('does not keep a hidden transition running after a hiddenUntilFound panel closes [col-30]', async () => {
			const { panel, trigger, user, restore } = await setup(
				'',
				`<div brnCollapsibleContent hiddenUntilFound class="fading-panel" data-testid="panel">${PANEL_CONTENT}</div>`,
				`.fading-panel {
					overflow: hidden;
					height: var(--collapsible-panel-height);
					opacity: 1;
					transition: height 150ms linear, opacity 150ms linear;
				}
				.fading-panel[data-starting-style],
				.fading-panel[data-ending-style] { height: 0; opacity: 0; }`,
			);
			restores.push(restore);
			await user.click(trigger);
			await waitFor(() => expect(panel).toHaveAttribute('data-open'));
			await waitFor(() => expect(panel.style.getPropertyValue('--collapsible-panel-height')).toBe('auto'));

			await user.click(trigger);
			await waitFor(() => expect(panel).toHaveAttribute('hidden', 'until-found'));
			await frames(2);
			expect(running(panel).length).toBe(0);
			expect(getComputedStyle(panel).opacity).toBe('0');
		});
	});

	describe('beforematch', () => {
		it('does not open or suppress the next trigger open when beforematch is canceled [col-31]', async () => {
			const details = vi.fn((sent: BrnCollapsibleChangeDetails) => {
				if (sent.reason === 'none') sent.cancel();
			});
			const { panel, trigger, user, view, restore } = await setup(
				'(expandedChangeDetails)="details($event)"',
				INLINE,
				TRANSITION,
				{ details },
			);
			restores.push(restore);
			fireBeforeMatch(panel);
			panel.removeAttribute('hidden');
			view.fixture.detectChanges();

			expect(details).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(panel).toHaveAttribute('data-closed');
			expect(panel).toHaveAttribute('data-starting-style');
			expect(getComputedStyle(panel).height).toBe('0px');
			await waitFor(() => expect(panel).toHaveAttribute('hidden', 'until-found'));

			await user.click(trigger);
			view.fixture.detectChanges();
			expect(details).toHaveBeenCalledTimes(2);
			expect(panel).toHaveAttribute('data-open');
			expect(panel.style.transitionDuration).toBe('123ms');
		});

		it('expands the panel while beforematch is being dispatched [col-32]', async () => {
			const { panel, restore } = await setup(
				'',
				`<div brnCollapsibleContent hiddenUntilFound class="transition-test-panel" data-testid="panel">
					${PANEL_CONTENT}
				</div>`,
				TRANSITION,
			);
			restores.push(restore);
			expect(panel).toHaveAttribute('data-starting-style');
			const revealed = { startingStyle: true, height: '' };
			panel.addEventListener('beforematch', () => {
				revealed.startingStyle = panel.hasAttribute('data-starting-style');
				panel.removeAttribute('hidden');
				revealed.height = getComputedStyle(panel).height;
			});
			fireBeforeMatch(panel);
			expect(revealed.startingStyle).toBe(false);
			expect(revealed.height).not.toBe('0px');
			expect(revealed.height).not.toBe('');
		});

		it('re-collapses the panel when the open state never arrives [col-33]', async () => {
			restores.push(allowMotion(), addStyles(TRANSITION));
			const view = await render(IgnoresReveals);
			view.fixture.detectChanges();
			const user = userEvent.setup();
			const panel = screen.getByTestId('panel');
			expect(panel).toHaveAttribute('data-starting-style');

			fireBeforeMatch(panel);
			panel.removeAttribute('hidden');
			expect(panel).not.toHaveAttribute('data-starting-style');

			await waitFor(() => expect(panel).toHaveAttribute('hidden', 'until-found'));
			expect(panel).toHaveAttribute('data-starting-style');
			expect(getComputedStyle(panel).height).toBe('0px');

			await user.click(screen.getByRole('button', { name: /Rerender/ }));
			view.fixture.detectChanges();
			expect(panel).toHaveAttribute('data-starting-style');
			expect(getComputedStyle(panel).height).toBe('0px');

			await user.click(screen.getByRole('button', { name: 'Trigger' }));
			view.fixture.detectChanges();
			expect(panel).toHaveAttribute('data-open');
			expect(getComputedStyle(panel).transitionDuration).toBe('0.123s');
		});

		it('re-collapses a keyframe panel when the open state never arrives [col-34]', async () => {
			restores.push(
				allowMotion(),
				addStyles(`
					@keyframes test-panel-slide-down { from { height: 0; } to { height: var(--collapsible-panel-height); } }
					@keyframes test-panel-slide-up { from { height: var(--collapsible-panel-height); } to { height: 0; } }
					.keyframe-test-panel { overflow: hidden; }
					.keyframe-test-panel[data-open] { animation: test-panel-slide-down 100ms ease-out; }
					.keyframe-test-panel[data-closed] { animation: test-panel-slide-up 100ms ease-in; }
				`),
			);
			const view = await render(IgnoresReveals, {
				componentProperties: { panelClass: 'keyframe-test-panel', duration: null },
			});
			view.fixture.detectChanges();
			const user = userEvent.setup();
			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });

			await user.click(trigger);
			await waitFor(() => expect(panel).toHaveAttribute('data-open'));
			await user.click(trigger);
			await waitFor(() => expect(panel).toHaveAttribute('hidden', 'until-found'));
			expect(panel).not.toHaveAttribute('data-starting-style');

			fireBeforeMatch(panel);
			panel.removeAttribute('hidden');
			await waitFor(() => expect(panel).toHaveAttribute('hidden', 'until-found'));
			expect(panel).not.toHaveAttribute('data-starting-style');

			await user.click(trigger);
			view.fixture.detectChanges();
			expect(panel).toHaveAttribute('data-open');
			expect(getComputedStyle(panel).animationDuration).toBe('0.1s');
			expect(panel.getAnimations().length).toBeGreaterThan(0);
		});

		it('uses `hidden="until-found" to hide panel when true [col-35, ngcol-28, ngcol-29]', async () => {
			const details = vi.fn();
			const change = vi.fn();
			const { panel, view, restore } = await setup(
				'data-testid="root" (expandedChangeDetails)="details($event)" (expandedChange)="change($event)"',
				`<div brnCollapsibleContent hiddenUntilFound data-testid="panel">${PANEL_CONTENT}</div>`,
				'',
				{ details, change },
			);
			restores.push(restore);
			expect(panel).toHaveAttribute('hidden', 'until-found');

			fireBeforeMatch(panel);
			view.fixture.detectChanges();
			expect(details).toHaveBeenCalledOnce();
			expect((details.mock.calls[0] as [BrnCollapsibleChangeDetails])[0].reason).toBe('none');
			expect((details.mock.calls[0] as [BrnCollapsibleChangeDetails])[0].event?.type).toBe('beforematch');
			expect(change).toHaveBeenCalledWith(true);
			expect(panel).toHaveAttribute('data-open');
			expect(panel).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('root')).toHaveAttribute('data-open');
		});

		it('ignores a match that belongs to a collapsible nested in its panel', async () => {
			const outer = vi.fn();
			const inner = vi.fn();
			const view = await render(
				`<brn-collapsible defaultExpanded (expandedChangeDetails)="outer($event)">
					<div brnCollapsibleContent hiddenUntilFound data-testid="outer">
						<brn-collapsible (expandedChangeDetails)="inner($event)">
							<div brnCollapsibleContent hiddenUntilFound data-testid="inner">nested</div>
						</brn-collapsible>
					</div>
				</brn-collapsible>`,
				{ imports, componentProperties: { outer, inner } },
			);
			view.fixture.detectChanges();
			fireBeforeMatch(screen.getByTestId('inner'));
			view.fixture.detectChanges();
			expect(inner).toHaveBeenCalledOnce();
			expect(outer).not.toHaveBeenCalled();
			expect(screen.getByTestId('inner')).toHaveAttribute('data-open');
		});

		it('should not open on beforematch when disabled [ngcol-30]', async () => {
			const change = vi.fn();
			const { panel, view, restore } = await setup(
				'disabled data-testid="root" (expandedChangeDetails)="change($event)" (expandedChange)="change($event)"',
				`<div brnCollapsibleContent hiddenUntilFound data-testid="panel">${PANEL_CONTENT}</div>`,
				'',
				{ change },
			);
			restores.push(restore);
			fireBeforeMatch(panel);
			panel.removeAttribute('hidden');
			view.fixture.detectChanges();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-open');
			expect(change).not.toHaveBeenCalled();
			await waitFor(() => expect(panel).toHaveAttribute('hidden', 'until-found'));
		});
	});
});
