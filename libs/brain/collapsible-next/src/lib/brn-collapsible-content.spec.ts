import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCollapsibleImports } from '../index';
import { BRN_COLLAPSIBLE_KEPT_MOUNTED, BRN_COLLAPSIBLE_SECOND_PANEL } from './brn-collapsible-dom';
import { PANEL_CONTENT, settle } from './brn-collapsible-testing.test';

const imports = [...BrnCollapsibleImports];

function variable(name: string): string {
	return screen.getByTestId('content').style.getPropertyValue(name);
}

function contentHeight(): number {
	return Number.parseFloat(variable('--brn-collapsible-content-height')) || 0;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible defaultExpanded>
			<button brnCollapsibleTrigger>Toggle</button>
			<brn-collapsible-content style="display: block; overflow: hidden" data-testid="content">
				<div>
					<div [style.height.px]="200">body</div>
					@if (extra()) {
						<div [style.height.px]="100">extra</div>
					}
				</div>
			</brn-collapsible-content>
		</brn-collapsible>
	`,
})
class DynamicContentSpec {
	public readonly extra = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible defaultExpanded>
			<button brnCollapsibleTrigger>Toggle</button>
			<brn-collapsible-content style="display: block; overflow: hidden" data-testid="content">
				{{ leading }}
				<div [style.height.px]="200">body</div>
			</brn-collapsible-content>
		</brn-collapsible>
	`,
})
class LeadingTextNodeSpec {
	public readonly leading = 'leading text';
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-collapsible defaultExpanded>
			<button brnCollapsibleTrigger>Toggle</button>
			<brn-collapsible-content
				style="display: block; overflow: hidden; height: var(--brn-collapsible-content-height, auto)"
				data-testid="content"
			>
				<div>
					<div [style.height.px]="200">body</div>
					@if (extra()) {
						<div [style.height.px]="100">extra</div>
					}
				</div>
			</brn-collapsible-content>
		</brn-collapsible>
	`,
})
class ClampedContentSpec {
	public readonly extra = signal(true);
}

describe('BrnCollapsibleContent', () => {
	it('warns when hiddenUntilFound overrides keepMounted={false} [col-2]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			const view = await render(
				`<brn-collapsible>
					<button brnCollapsibleTrigger>Trigger</button>
					<div *brnCollapsiblePresence brnCollapsibleContent hiddenUntilFound>${PANEL_CONTENT}</div>
				</brn-collapsible>`,
				{ imports },
			);
			await settle(view.fixture);
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
			expect(warn).not.toHaveBeenCalled();

			fireEvent.click(screen.getByRole('button'));
			await settle(view.fixture);
			expect(warn).toHaveBeenCalledWith(BRN_COLLAPSIBLE_KEPT_MOUNTED);

			fireEvent.click(screen.getByRole('button'));
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
		} finally {
			warn.mockRestore();
		}
	});

	it('keeps the first content as the panel and reports a second one', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const view = await render(
				`<brn-collapsible defaultExpanded>
					<button brnCollapsibleTrigger>Trigger</button>
					@if (first) { <div brnCollapsibleContent id="first">first</div> }
					@if (second) { <div brnCollapsibleContent id="second">second</div> }
				</brn-collapsible>`,
				{ imports, componentProperties: { first: true, second: true } },
			);
			await settle(view.fixture);
			expect(error).toHaveBeenCalledWith(
				BRN_COLLAPSIBLE_SECOND_PANEL,
				screen.getByText('first'),
				screen.getByText('second'),
			);
			expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'first');

			await view.rerender({ componentProperties: { second: false }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'first');

			await view.rerender({ componentProperties: { second: true, first: false }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'second');
		} finally {
			error.mockRestore();
		}
	});

	describe('keepMounted', () => {
		it('does not unmount the panel when true [col-3]', async () => {
			const view = await render(
				`<brn-collapsible [(expanded)]="expanded">
					<button brnCollapsibleTrigger></button>
					<div brnCollapsibleContent>${PANEL_CONTENT}</div>
				</brn-collapsible>`,
				{ imports, componentProperties: { expanded: false } },
			);
			await settle(view.fixture);
			const trigger = screen.getByRole('button');
			const panel = screen.getByText(PANEL_CONTENT);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(panel).not.toBeVisible();
			expect(panel).toHaveAttribute('data-closed');

			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger.getAttribute('aria-controls')).toBe(panel.getAttribute('id'));
			expect(panel).toBeVisible();
			expect(panel).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('data-panel-open');

			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(trigger.getAttribute('aria-controls')).toBe(null);
			expect(screen.getByText(PANEL_CONTENT)).toBe(panel);
			expect(panel).not.toBeVisible();
			expect(panel).toHaveAttribute('data-closed');
		});

		it('keeps a presence template mounted while closed when it is told to', async () => {
			const view = await render(
				`<brn-collapsible>
					<button brnCollapsibleTrigger></button>
					<div *brnCollapsiblePresence="let none; keepMounted: keep" brnCollapsibleContent>${PANEL_CONTENT}</div>
				</brn-collapsible>`,
				{ imports, componentProperties: { keep: true } },
			);
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('hidden');

			await view.rerender({ componentProperties: { keep: false }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await view.rerender({ componentProperties: { keep: true }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('hidden');
		});

		it('hides the panel after external controlled close when true and no animations are applied [col-4]', async () => {
			const view = await render(
				`<brn-collapsible [expanded]="expanded" (expandedChange)="expanded = $event">
					<button brnCollapsibleTrigger>Trigger</button>
					<div brnCollapsibleContent>${PANEL_CONTENT}</div>
				</brn-collapsible>
				<button (click)="expanded = !expanded">toggle externally</button>`,
				{ imports, componentProperties: { expanded: false } },
			);
			await settle(view.fixture);
			const user = userEvent.setup();
			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const external = screen.getByRole('button', { name: 'toggle externally' });
			const panel = screen.getByText(PANEL_CONTENT);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(panel).toHaveAttribute('hidden');
			expect(panel).toHaveAttribute('data-closed');
			expect(panel).not.toHaveAttribute('data-ending-style');

			await user.click(external);
			view.fixture.detectChanges();
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(panel).not.toHaveAttribute('hidden');
			expect(panel).toHaveAttribute('data-open');

			await user.click(external);
			view.fixture.detectChanges();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(panel).toHaveAttribute('hidden');
			expect(panel).toHaveAttribute('data-closed');
			expect(panel).not.toHaveAttribute('data-ending-style');
		});
	});

	it('unmounts a panel that mounts after the close has already entered the ending phase [col-5]', async () => {
		const statuses: string[] = [];
		const view = await render(
			`<brn-collapsible defaultExpanded #collapsible="brnCollapsible">
				<button brnCollapsibleTrigger>Trigger</button>
				{{ seen(collapsible.transitionStatus()) }}
				@if (collapsible.isExpanded() || collapsible.transitionStatus() === 'ending') {
					<div brnCollapsibleContent>${PANEL_CONTENT}</div>
				}
			</brn-collapsible>`,
			{
				imports,
				componentProperties: {
					seen: (status: string) => {
						statuses.push(status);
						return '';
					},
				},
			},
		);
		await settle(view.fixture);
		expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);

		fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));
		await settle(view.fixture);
		expect(statuses).toContain('ending');
		expect(statuses.at(-1)).toBe('unmounted');
		expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
	});

	describe('content dimension CSS variables', () => {
		it('measures the natural content height [old-col-1, ngcol-31]', async () => {
			await render(DynamicContentSpec);
			await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(200));
		});

		it('should set --ngp-collapsible-content-width when open [ngcol-32]', async () => {
			await render(DynamicContentSpec);
			await waitFor(() => {
				expect(variable('--brn-collapsible-content-width')).not.toBe('');
				expect(variable('--brn-collapsible-content-width')).not.toBe('0px');
			});
		});

		it('re-measures when content is added [old-col-2, ng-col-1]', async () => {
			const { fixture } = await render(DynamicContentSpec);
			await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(200));
			fixture.componentInstance.extra.set(true);
			fixture.detectChanges();
			await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(300));
		});

		it('does not crash when the projected content starts with a text node [old-col-3, ng-col-2]', async () => {
			await render(LeadingTextNodeSpec);
			await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(200));
		});

		it('shrinks the measured height when content is removed while clamped [old-col-4]', async () => {
			const { fixture } = await render(ClampedContentSpec);
			await waitFor(() => expect(contentHeight()).toBeGreaterThanOrEqual(300));
			fixture.componentInstance.extra.set(false);
			fixture.detectChanges();
			await waitFor(() => expect(contentHeight()).toBeLessThan(300));
		});

		it('should shrink the height variable when the content gets smaller [ngcol-33]', async () => {
			await render(
				`<div brnCollapsible defaultExpanded>
					<div data-testid="content" brnCollapsibleContent
						style="overflow: hidden; height: var(--brn-collapsible-content-height, 0px)">
						<div style="height: 60px"></div>
						<div data-testid="extra" style="height: 40px"></div>
					</div>
				</div>`,
				{ imports },
			);
			await waitFor(() => expect(variable('--brn-collapsible-content-height')).toBe('100px'));
			screen.getByTestId('extra').remove();
			await waitFor(() => expect(variable('--brn-collapsible-content-height')).toBe('60px'));
			expect(screen.getByTestId('content').clientHeight).toBe(60);
		});

		it('does not publish a size while the open panel is not rendered, and measures it once it is [ng-col-4]', async () => {
			const view = await render(
				`<div data-testid="container" style="display: none">
					<div brnCollapsible defaultExpanded>
						<div data-testid="content" brnCollapsibleContent><div style="height: 60px"></div></div>
					</div>
				</div>`,
				{ imports },
			);
			await settle(view.fixture);
			expect(variable('--brn-collapsible-content-height')).toBe('');
			screen.getByTestId('container').style.display = 'block';
			await waitFor(() => expect(variable('--brn-collapsible-content-height')).toBe('60px'));
		});

		it('should not set the height variable when closed [ngcol-34]', async () => {
			const view = await render(
				`<div brnCollapsible><div data-testid="content" brnCollapsibleContent>Content</div></div>`,
				{ imports },
			);
			await settle(view.fixture);
			expect(variable('--brn-collapsible-content-height')).toBe('');
			expect(variable('--collapsible-panel-height')).toBe('auto');
		});
	});

	describe('data-enter and data-exit attributes', () => {
		const toggled = async (attributes: string) => {
			const view = await render(
				`<div brnCollapsible ${attributes}>
					<button brnCollapsibleTrigger>Toggle</button>
					<div data-testid="content" brnCollapsibleContent>Content</div>
				</div>`,
				{ imports },
			);
			return { view, content: screen.getByTestId('content') };
		};

		it('should not set data-enter or data-exit on initial render [ngcol-35]', async () => {
			const { content } = await toggled('defaultExpanded');
			expect(content).not.toHaveAttribute('data-enter');
			expect(content).not.toHaveAttribute('data-exit');
		});

		it('should set data-enter when it opens via user interaction [ngcol-36]', async () => {
			const { content, view } = await toggled('');
			fireEvent.click(screen.getByRole('button'));
			view.fixture.detectChanges();
			expect(content).toHaveAttribute('data-enter');
			expect(content).not.toHaveAttribute('data-exit');
			await settle(view.fixture);
			expect(content).not.toHaveAttribute('data-enter');
		});
	});
});
