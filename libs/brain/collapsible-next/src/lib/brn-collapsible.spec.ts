import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { axe } from '@spartan-ng/brain/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCollapsibleImports } from '../index';
import { PANEL_CONTENT, settle } from './brn-collapsible-testing.test';
import type { BrnCollapsibleChangeDetails } from './brn-collapsible-token';

const imports = [...BrnCollapsibleImports];

interface Bindings {
	readonly attributes?: string;
	readonly panel?: string;
	readonly properties?: Record<string, unknown>;
}

async function setup({ attributes = '', panel, properties = {} }: Bindings = {}) {
	const view = await render(
		`
		<brn-collapsible data-testid="root" ${attributes}>
			<button brnCollapsibleTrigger data-testid="trigger">Trigger</button>
			${panel ?? `<div *brnCollapsiblePresence brnCollapsiblePanel data-testid="panel">${PANEL_CONTENT}</div>`}
		</brn-collapsible>
		`,
		{ imports, componentProperties: properties },
	);
	await settle(view.fixture);
	return { view, user: userEvent.setup(), root: screen.getByTestId('root'), trigger: screen.getByTestId('trigger') };
}

const KEPT = `<div brnCollapsiblePanel data-testid="panel">${PANEL_CONTENT}</div>`;

describe('BrnCollapsible', () => {
	describe('ARIA attributes', () => {
		it('sets ARIA attributes [col-37]', async () => {
			const { trigger } = await setup({ attributes: 'defaultOpen' });
			const panel = screen.getByTestId('panel');
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('aria-controls');
			expect(panel.id).toContain('brn-collapsible-content-');
			expect(trigger.getAttribute('aria-controls')).toBe(panel.getAttribute('id'));
			expect(await axe(screen.getByTestId('root'))).toHaveNoViolations();
		});

		it('references manual panel id in trigger aria-controls [col-38]', async () => {
			const { trigger } = await setup({
				attributes: 'defaultOpen',
				panel: `<div brnCollapsiblePanel id="custom-panel-id" data-testid="panel"></div>`,
			});
			expect(trigger).toHaveAttribute('aria-controls', 'custom-panel-id');
			expect(screen.getByTestId('panel')).toHaveAttribute('id', 'custom-panel-id');
		});

		it('should set aria-controls to the content id [ngcol-6]', async () => {
			const { trigger, view } = await setup({ panel: KEPT });
			expect(trigger).not.toHaveAttribute('aria-controls');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger.getAttribute('aria-controls')).toBe(screen.getByTestId('panel').getAttribute('id'));
		});

		it('unregisters and restores the generated panel id when the panel remounts [col-39]', async () => {
			const { trigger, view } = await setup({
				attributes: 'defaultOpen',
				panel: `@if (mounted) { <div brnCollapsiblePanel data-testid="panel"></div> }`,
				properties: { mounted: true },
			});
			expect(trigger).toHaveAttribute('aria-controls', screen.getByTestId('panel').id);

			await view.rerender({ componentProperties: { mounted: false }, partialUpdate: true });
			await settle(view.fixture);
			expect(trigger).not.toHaveAttribute('aria-controls');

			await view.rerender({ componentProperties: { mounted: true }, partialUpdate: true });
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-controls', screen.getByTestId('panel').id);
		});

		it('should not put a role on the content (standalone disclosure) [ngcol-27]', async () => {
			await setup({ panel: KEPT });
			expect(screen.getByTestId('panel')).not.toHaveAttribute('role');
			expect(screen.getByTestId('panel')).not.toHaveAttribute('aria-labelledby');
		});
	});

	describe('collapsible status', () => {
		it('disabled status [col-40]', async () => {
			const { trigger } = await setup({ attributes: 'disabled' });
			expect(trigger).toHaveAttribute('data-disabled');
		});

		it('does not toggle or call onOpenChange when clicked while disabled [col-41, ngcol-11]', async () => {
			const change = vi.fn();
			const { trigger, user, view } = await setup({
				attributes: 'disabled (openChange)="change($event)" (openChangeDetails)="change($event)"',
				properties: { change },
			});
			await user.click(trigger);
			await settle(view.fixture);
			expect(change).not.toHaveBeenCalled();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('should set data-disabled on the root, trigger and content [ngcol-12]', async () => {
			const { root, trigger } = await setup({ attributes: 'disabled', panel: KEPT });
			for (const part of [root, trigger, screen.getByTestId('panel')]) expect(part).toHaveAttribute('data-disabled');
		});

		it('should be closed by default [ngcol-1]', async () => {
			const { root, trigger } = await setup();
			expect(root).not.toHaveAttribute('data-open');
			expect(root).toHaveAttribute('data-closed');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});

		it('should be open when defaultOpen is set (uncontrolled) [ngcol-2]', async () => {
			const { root, trigger } = await setup({ attributes: 'defaultOpen' });
			expect(root).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		it('should stay uncontrolled when the open binding is explicitly undefined [ngcol-3]', async () => {
			const { root, trigger, view } = await setup({
				attributes: '[open]="expanded" defaultOpen',
				properties: { expanded: undefined },
			});
			expect(root).toHaveAttribute('data-open');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(root).not.toHaveAttribute('data-open');
		});

		it('should set data-open / data-closed on all parts [ngcol-25]', async () => {
			const { root, trigger } = await setup({ attributes: 'defaultOpen', panel: KEPT });
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(trigger).not.toHaveAttribute('data-open');
			for (const part of [root, trigger, screen.getByTestId('panel')]) {
				expect(part).not.toHaveAttribute('data-closed');
				expect(part).not.toHaveAttribute('data-state');
			}
			for (const part of [root, screen.getByTestId('panel')]) {
				expect(part).toHaveAttribute('data-open');
			}
		});

		it('gives the trigger the data attributes of the Base UI trigger and no other, open and closed without motion', async () => {
			const { user, trigger } = await setup({ panel: KEPT });
			const names = () =>
				trigger.getAttributeNames().filter((name) => name.startsWith('data-') && name !== 'data-testid');
			expect(names()).toEqual([]);
			await user.click(trigger);
			expect(names()).toEqual(['data-panel-open']);
			await user.click(trigger);
			expect(names()).toEqual([]);
		});

		it('should reflect orientation on all parts [ngcol-26]', async () => {
			const { root, trigger } = await setup({ attributes: 'orientation="horizontal"', panel: KEPT });
			expect(trigger).not.toHaveAttribute('data-orientation');
			for (const part of [root, screen.getByTestId('panel')]) {
				expect(part).toHaveAttribute('data-orientation', 'horizontal');
			}
		});
	});

	describe('change details', () => {
		it('calls onOpenChange with eventDetails [col-42]', async () => {
			const details = vi.fn();
			const change = vi.fn();
			const { trigger, user } = await setup({
				attributes: '(openChangeDetails)="details($event)" (openChange)="change($event)"',
				properties: { details, change },
			});
			await user.click(trigger);
			expect(details).toHaveBeenCalledOnce();
			const [sent] = details.mock.calls[0] as [BrnCollapsibleChangeDetails];
			expect(sent.open).toBe(true);
			expect(sent.reason).toBe('trigger-press');
			expect(sent.event).toBeInstanceOf(MouseEvent);
			expect(typeof sent.cancel).toBe('function');
			expect(change.mock.calls).toEqual([[true]]);
		});

		it('eventDetails.cancel() prevents opening while uncontrolled [col-43]', async () => {
			const details = vi.fn((sent: BrnCollapsibleChangeDetails) => {
				sent.cancel();
			});
			const change = vi.fn();
			const { trigger, user, view } = await setup({
				attributes: '(openChangeDetails)="details($event)" (openChange)="change($event)"',
				properties: { details, change },
			});
			await user.click(trigger);
			await settle(view.fixture);
			expect(details).toHaveBeenCalledOnce();
			expect(change).not.toHaveBeenCalled();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('eventDetails.cancel() prevents closing while uncontrolled [col-44]', async () => {
			const details = vi.fn((sent: BrnCollapsibleChangeDetails) => {
				sent.cancel();
			});
			const { trigger, user, view } = await setup({
				attributes: 'defaultOpen (openChangeDetails)="details($event)"',
				properties: { details },
			});
			await user.click(trigger);
			await settle(view.fixture);
			expect(details).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
		});
	});

	describe('open state', () => {
		it('controlled trigger presses request open and close state changes [col-45, ngcol-24]', async () => {
			@Component({
				imports,
				changeDetection: ChangeDetectionStrategy.OnPush,
				template: `
					<brn-collapsible [(open)]="expanded">
						<button brnCollapsibleTrigger>trigger</button>
						<div *brnCollapsiblePresence brnCollapsiblePanel>This is panel content</div>
					</brn-collapsible>
				`,
			})
			class App {
				public readonly expanded = signal(false);
			}
			const view = await render(App);
			const user = userEvent.setup();
			const trigger = screen.getByRole('button', { name: 'trigger' });
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await user.click(trigger);
			await settle(view.fixture);
			expect(view.fixture.componentInstance.expanded()).toBe(true);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);

			await user.click(trigger);
			await settle(view.fixture);
			expect(view.fixture.componentInstance.expanded()).toBe(false);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			view.fixture.componentInstance.expanded.set(true);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		it('does not change controlled open state without an external update [col-46, ngcol-23]', async () => {
			const change = vi.fn();
			const { root, trigger, user, view } = await setup({
				attributes: '[open]="false" (openChange)="change($event)"',
				properties: { change },
			});
			await user.click(trigger);
			await settle(view.fixture);
			expect(change).toHaveBeenCalledOnce();
			expect(change).toHaveBeenCalledWith(true);
			expect(root).not.toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('controlled mode [col-47]', async () => {
			const { trigger, view } = await setup({ attributes: '[open]="expanded"', properties: { expanded: false } });
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await view.rerender({ componentProperties: { expanded: true }, partialUpdate: true });
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('aria-controls');
			expect(screen.getByText(PANEL_CONTENT)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('data-panel-open');

			await view.rerender({ componentProperties: { expanded: false }, partialUpdate: true });
			await settle(view.fixture);
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('uncontrolled mode [col-48, ngcol-8]', async () => {
			const change = vi.fn();
			const { root, trigger, user, view } = await setup({
				attributes: '(openChange)="change($event)"',
				properties: { change },
			});
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await user.click(trigger);
			await settle(view.fixture);
			expect(root).toHaveAttribute('data-open');
			expect(change).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('aria-controls');
			expect(screen.getByText(PANEL_CONTENT)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('data-panel-open');

			await user.click(trigger);
			await settle(view.fixture);
			expect(root).not.toHaveAttribute('data-open');
			expect(change).toHaveBeenLastCalledWith(false);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).not.toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('toggles through the public toggle() and respects disabled', async () => {
			const { root, view } = await setup({
				attributes: '#collapsible="brnCollapsible" [disabled]="disabled"',
				panel: `${KEPT}<button data-testid="outside" (click)="collapsible.toggle()">outside</button>`,
				properties: { disabled: false },
			});
			fireEvent.click(screen.getByTestId('outside'));
			await settle(view.fixture);
			expect(root).toHaveAttribute('data-open');
			await view.rerender({ componentProperties: { disabled: true }, partialUpdate: true });
			fireEvent.click(screen.getByTestId('outside'));
			await settle(view.fixture);
			expect(root).toHaveAttribute('data-open');
		});
	});

	describe('keyboard interactions', () => {
		const ignores = async (key: string) => {
			const change = vi.fn();
			const { trigger, user, view } = await setup({
				attributes: 'disabled (openChange)="change($event)"',
				properties: { change },
			});
			await user.keyboard('[Tab]');
			expect(trigger).not.toHaveFocus();
			await user.keyboard(`[${key}]`);
			await settle(view.fixture);
			expect(change).not.toHaveBeenCalled();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		};

		const toggles = async (key: string) => {
			const { trigger, user, view } = await setup();
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await user.keyboard('[Tab]');
			expect(trigger).toHaveFocus();
			await user.keyboard(`[${key}]`);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(screen.getByText(PANEL_CONTENT)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');

			await user.keyboard(`[${key}]`);
			await settle(view.fixture);
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(trigger).not.toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		};

		it('key: Enter does not toggle or call onOpenChange when disabled [col-50]', () => ignores('Enter'));
		it('key: Space does not toggle or call onOpenChange when disabled [col-50]', () => ignores('Space'));
		it('key: Enter should toggle the Collapsible [col-51, ngcol-9]', () => toggles('Enter'));
		it('key: Space should toggle the Collapsible [col-51, ngcol-10]', () => toggles('Space'));
	});
});

describe('BrnCollapsibleTrigger', () => {
	it('throws when rendered outside a Collapsible.Root [col-52]', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			await expect(render(`<button brnCollapsibleTrigger></button>`, { imports })).rejects.toThrow(
				'Collapsible trigger directive can only be used inside a brn-collapsible element.',
			);
		} finally {
			error.mockRestore();
		}
	});

	it('throws when the content is rendered outside a collapsible [col-52]', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			await expect(render(`<div brnCollapsiblePanel></div>`, { imports })).rejects.toThrow(
				'Collapsible panel directive can only be used inside a brn-collapsible element.',
			);
		} finally {
			error.mockRestore();
		}
	});

	it('should set type="button" on a button host [ngcol-4]', async () => {
		const { trigger } = await setup();
		expect(trigger).toHaveAttribute('type', 'button');
	});

	it('should reflect open state via aria-expanded [ngcol-7]', async () => {
		const { trigger } = await setup({ attributes: 'defaultOpen' });
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
	});

	it('renders the disabled attribute when disabled [col-54]', async () => {
		const { trigger } = await setup({ attributes: 'disabled' });
		expect(trigger).toBeDisabled();
		expect(trigger).not.toHaveAttribute('aria-disabled');
	});

	it('stays disabled when the root is disabled and `disabled={false}` is passed [col-55]', async () => {
		const change = vi.fn();
		const view = await render(
			`<brn-collapsible disabled (openChange)="change($event)">
				<button brnCollapsibleTrigger [disabled]="false">Trigger</button>
			</brn-collapsible>`,
			{ imports, componentProperties: { change } },
		);
		const trigger = screen.getByRole('button', { name: 'Trigger' });
		expect(trigger).toBeDisabled();
		await userEvent.setup().click(trigger);
		await settle(view.fixture);
		expect(change).not.toHaveBeenCalled();
	});

	it('adds data-disabled when only the trigger is disabled [col-56]', async () => {
		await render(
			`<brn-collapsible data-testid="root"><button brnCollapsibleTrigger disabled>Trigger</button></brn-collapsible>`,
			{ imports },
		);
		expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute('data-disabled');
		expect(screen.getByRole('button', { name: 'Trigger' })).toBeDisabled();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-disabled');
	});

	it('does not toggle through toggle() or a click the model receives while only the trigger is disabled [ng-col-3]', async () => {
		const change = vi.fn();
		const view = await render(
			`<brn-collapsible data-testid="root" (openChange)="change($event)">
				<button brnCollapsibleTrigger #trigger="brnCollapsibleTrigger" [disabled]="disabled">Trigger</button>
				<button data-testid="outside" (click)="trigger.toggle()">outside</button>
			</brn-collapsible>`,
			{ imports, componentProperties: { change, disabled: true } },
		);
		const root = screen.getByTestId('root');
		fireEvent.click(screen.getByTestId('outside'));
		fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));
		await settle(view.fixture);
		expect(root).toHaveAttribute('data-closed');
		expect(change).not.toHaveBeenCalled();
		await view.rerender({ componentProperties: { disabled: false }, partialUpdate: true });
		fireEvent.click(screen.getByTestId('outside'));
		await settle(view.fixture);
		expect(root).toHaveAttribute('data-open');
		expect(change).toHaveBeenCalledWith(true);
	});
});

describe('BrnCollapsible, the 1.x behaviour', () => {
	const legacy = async (disabled = false) => {
		const view = await render(
			`
			<brn-collapsible ${disabled ? 'disabled' : ''} data-testid="root">
				<div>
					<h4>&#64;peduarte starred 3 repositories</h4>
					<button brnCollapsibleTrigger data-testid="trigger">Toggle</button>
				</div>
				<div>&#64;radix-ui/primitives</div>
				<brn-collapsible-panel data-testid="content">
					<div>&#64;radix-ui/colors</div>
					<div>&#64;stitches/react</div>
				</brn-collapsible-panel>
			</brn-collapsible>
			`,
			{ imports },
		);
		await settle(view.fixture);
		return { view, user: userEvent.setup(), trigger: screen.getByTestId('trigger') };
	};

	const validate = async (state: 'open' | 'closed') => {
		const root = screen.getByTestId('root');
		const trigger = screen.getByTestId('trigger');
		const content = screen.getByTestId('content');
		const other = state === 'open' ? 'closed' : 'open';
		expect(root).toHaveAttribute(`data-${state}`, '');
		expect(root).not.toHaveAttribute(`data-${other}`);
		if (state === 'open') expect(trigger).toHaveAttribute('data-panel-open', '');
		else expect(trigger).not.toHaveAttribute('data-panel-open');
		expect(trigger).toHaveAttribute('aria-expanded', String(state === 'open'));
		expect(content).toHaveAttribute(`data-${state}`, '');
		expect(content).not.toHaveAttribute(`data-${other}`);
		expect(content).toBeInTheDocument();
		expect(content.id).toContain('brn-collapsible-content');
		expect(await axe(root)).toHaveNoViolations();
	};

	it('mouse click on element toggles collapsible [old-col-7]', async () => {
		const { user, view, trigger } = await legacy();
		await validate('closed');
		await user.click(trigger);
		await settle(view.fixture);
		await validate('open');
		expect(trigger).toHaveAttribute('aria-controls', screen.getByTestId('content').id);
		await user.click(trigger);
		await settle(view.fixture);
		await validate('closed');
	});

	it('focus with tab and enter toggles collapsible [old-col-8]', async () => {
		const { user, view } = await legacy();
		await validate('closed');
		await user.keyboard('[Tab][Enter]');
		await settle(view.fixture);
		await validate('open');
		await user.keyboard('[Enter]');
		await settle(view.fixture);
		await validate('closed');
		await user.keyboard('[Enter]');
		await settle(view.fixture);
		await validate('open');
	});

	it('focus with tab and space toggles collapsible [old-col-9]', async () => {
		const { user, view } = await legacy();
		await validate('closed');
		await user.keyboard('[Tab][Space]');
		await settle(view.fixture);
		await validate('open');
		await user.keyboard('[Space]');
		await settle(view.fixture);
		await validate('closed');
		await user.keyboard('[Space]');
		await settle(view.fixture);
		await validate('open');
	});

	it('sets no disabled attribute on the root when the bound input is true, only data-disabled', async () => {
		await render(
			`<div brnCollapsible [disabled]="true" data-testid="root"><button brnCollapsibleTrigger>Trigger</button></div>`,
			{ imports: [...BrnCollapsibleImports] },
		);
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
		expect(screen.getByTestId('root')).not.toHaveAttribute('disabled');
		expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute('disabled');
	});

	it('disabled adds correct aria attributes and prevents toggle [old-col-10]', async () => {
		const { user, view, trigger } = await legacy(true);
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
		expect(trigger).toHaveAttribute('disabled');
		await validate('closed');
		await user.click(trigger);
		await settle(view.fixture);
		await validate('closed');
		await user.keyboard('[Enter]');
		await settle(view.fixture);
		await validate('closed');
		await user.keyboard('[Space]');
		await settle(view.fixture);
		await validate('closed');
	});
});
