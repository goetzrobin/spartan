import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnAccordionImports } from '../index';
import { BRN_ACCORDION_PANEL_KEPT_MOUNTED } from './brn-accordion-dom';
import {
	accordionOf,
	addStyles,
	allowMotion,
	itemOf,
	PANEL_CONTENT_1,
	PANEL_CONTENT_2,
	settle,
	two,
} from './brn-accordion-testing.test';
import { BRN_ACCORDION_ITEM_MISSING, BRN_ACCORDION_ROOT_MISSING } from './brn-accordion-token';

const imports = [...BrnAccordionImports];

async function setup(template: string, properties: Record<string, unknown> = {}) {
	const view = await render(template, { imports, componentProperties: properties });
	await settle(view.fixture);
	return { view, user: userEvent.setup() };
}

async function rejects(template: string, message: string): Promise<void> {
	const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
	try {
		await expect(render(template, { imports })).rejects.toThrow(message);
	} finally {
		error.mockRestore();
	}
}

describe('BrnAccordionHeader', () => {
	it('throws when rendered outside an Accordion.Item [acc-1]', () =>
		rejects(`<h3 brnAccordionHeader></h3>`, BRN_ACCORDION_ITEM_MISSING));

	it('throws when rendered in an accordion but outside an item', () =>
		rejects(`<div brnAccordion><h3 brnAccordionHeader></h3></div>`, BRN_ACCORDION_ITEM_MISSING));
});

describe('BrnAccordionItem', () => {
	it('throws when rendered outside an Accordion.Root [acc-3]', () =>
		rejects(`<div brnAccordionItem></div>`, BRN_ACCORDION_ROOT_MISSING));

	it.each([
		['a trigger', `<button brnAccordionTrigger></button>`],
		['a content', `<div brnAccordionContent></div>`],
		['a presence', `<div *brnAccordionPresence></div>`],
		['lazy content', `<ng-template brnAccordionContentLazy></ng-template>`],
	])('throws for %s outside an item', (_, part) =>
		rejects(`<div brnAccordion>${part}</div>`, BRN_ACCORDION_ITEM_MISSING),
	);
});

describe('BrnAccordionContent', () => {
	it('warns when a panel enables hiddenUntilFound and disables keepMounted [acc-7]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			const { user, view } = await setup(
				accordionOf(
					'[defaultValue]="[0]"',
					`<div brnAccordionItem [value]="0">
						<button brnAccordionTrigger>Trigger</button>
						<div *brnAccordionPresence="let panel; keepMounted: false" brnAccordionContent hiddenUntilFound>
							${PANEL_CONTENT_1}
						</div>
					</div>`,
				),
			);
			expect(warn).toHaveBeenCalledWith(BRN_ACCORDION_PANEL_KEPT_MOUNTED);
			expect(warn).toHaveBeenCalledTimes(1);

			await user.click(screen.getByRole('button'));
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_1).getAttribute('hidden')).toBe('until-found');
			expect(warn).toHaveBeenCalledTimes(1);
		} finally {
			warn.mockRestore();
		}
	});

	it.each([
		['the content', accordionOf('', itemOf(1, { panel: 'hiddenUntilFound' }))],
		['the accordion', accordionOf('hiddenUntilFound', itemOf(1))],
	])(
		'does not warn when hiddenUntilFound on %s keeps a panel mounted that nobody asked to unmount',
		async (_, template) => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			try {
				const { user, view } = await setup(template);
				await user.click(screen.getByRole('button'));
				await settle(view.fixture);
				await user.click(screen.getByRole('button'));
				await settle(view.fixture);
				expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('hidden', 'until-found');
				expect(warn).not.toHaveBeenCalled();
			} finally {
				warn.mockRestore();
			}
		},
	);

	describe('keepMounted and hiddenUntilFound', () => {
		it('passes root keepMounted to closed panels [acc-9]', async () => {
			await setup(accordionOf('keepMounted', itemOf(1, { item: '[value]="0"' })));
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('hidden');
		});

		it('unmounts a closed panel in a presence, and keeps one without a presence', async () => {
			await setup(accordionOf('', itemOf(1), itemOf(2, { presence: false })));
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('hidden', '');
		});

		it('passes root hiddenUntilFound to closed panels and allows panel overrides [acc-10]', async () => {
			await setup(
				accordionOf(
					'hiddenUntilFound keepMounted',
					itemOf(1, { item: '[value]="0"' }),
					`<div brnAccordionItem [value]="1">
						<button brnAccordionTrigger>Trigger 2</button>
						<div
							*brnAccordionPresence="let panel; keepMounted: false"
							brnAccordionContent
							[hiddenUntilFound]="false"
						>
							Overridden panel
						</div>
					</div>`,
				),
			);
			expect(screen.getByText(PANEL_CONTENT_1).getAttribute('hidden')).toBe('until-found');
			expect(screen.queryByText('Overridden panel')).toBe(null);
		});

		it('settles on unmounted when a panel turns the accordion hiddenUntilFound off for itself', async () => {
			const mounts = vi.fn();
			const { user, view } = await setup(
				accordionOf(
					'hiddenUntilFound',
					itemOf(1, { panel: '[hiddenUntilFound]="false" [attr.data-mounted]="mounts()"' }),
				),
				{ mounts },
			);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(mounts.mock.calls.length).toBeLessThan(4);
			await user.click(screen.getByRole('button'));
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_1)).not.toHaveAttribute('hidden');
			await user.click(screen.getByRole('button'));
			await settle(view.fixture);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		});

		it('follows the accordion when its hiddenUntilFound and keepMounted change', async () => {
			const { view } = await setup(
				accordionOf('[hiddenUntilFound]="found" [keepMounted]="kept"', itemOf(1), itemOf(2, { presence: false })),
				{ found: false, kept: undefined },
			);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('hidden', '');

			await view.rerender({ componentProperties: { found: true }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('hidden', 'until-found');
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('hidden', 'until-found');

			await view.rerender({ componentProperties: { found: false, kept: true }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('hidden', '');

			await view.rerender({ componentProperties: { kept: undefined }, partialUpdate: true });
			await settle(view.fixture);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		});
	});

	describe('CSS transitions', () => {
		const restores: (() => void)[] = [];
		afterEach(() => {
			for (const restore of restores.splice(0)) restore();
		});

		it('keeps the closing panel visible until its exit transition completes when switching items [acc-11]', async () => {
			restores.push(
				allowMotion(),
				addStyles(`
					.transition-test-panel {
						overflow: hidden;
						height: var(--accordion-panel-height);
						transition: height 300ms linear;
					}
					.transition-test-panel[data-starting-style],
					.transition-test-panel[data-ending-style] {
						height: 0;
					}
				`),
			);
			const view = await render(
				`<div brnAccordion [defaultValue]="[0]" type="single">
					<div brnAccordionItem [value]="0">
						<h3 brnAccordionHeader><button brnAccordionTrigger>Trigger 1</button></h3>
						<div brnAccordionContent class="transition-test-panel" data-testid="panel-1">First panel</div>
					</div>
					<div brnAccordionItem [value]="1">
						<h3 brnAccordionHeader><button brnAccordionTrigger>Trigger 2</button></h3>
						<div brnAccordionContent class="transition-test-panel" data-testid="panel-2">Second panel</div>
					</div>
				</div>`,
				{ imports },
			);
			view.fixture.detectChanges();
			const panel1 = screen.getByTestId('panel-1');
			const panel2 = screen.getByTestId('panel-2');
			await waitFor(() => expect(panel1.style.getPropertyValue('--accordion-panel-height')).toBe('auto'));
			expect(panel1).toHaveAttribute('data-open');

			await userEvent.setup().click(screen.getByRole('button', { name: 'Trigger 2' }));
			await waitFor(() => {
				expect({
					panel1EndingStyle: panel1.hasAttribute('data-ending-style'),
					panel1Hidden: panel1.hasAttribute('hidden'),
					panel1HeightInPx: /px$/.test(panel1.style.getPropertyValue('--accordion-panel-height')),
					panel2Open: panel2.hasAttribute('data-open'),
				}).toEqual({ panel1EndingStyle: true, panel1Hidden: false, panel1HeightInPx: true, panel2Open: true });
			});
			await waitFor(() => expect(panel1).toHaveAttribute('hidden'));
			expect(panel2).not.toHaveAttribute('hidden');
		});
	});
});

describe('BrnAccordionTrigger', () => {
	it('renders the disabled attribute when disabled [acc-46]', async () => {
		await setup(accordionOf('', itemOf(1, { item: 'disabled' })));
		const trigger = screen.getByRole('button', { name: 'Trigger 1' });
		expect(trigger).toBeDisabled();
		expect(trigger).not.toHaveAttribute('aria-disabled');
	});

	it('adds data-disabled when only the trigger is disabled [acc-47]', async () => {
		await setup(accordionOf('', itemOf(1, { trigger: 'disabled' })));
		const trigger = screen.getByRole('button', { name: 'Trigger 1' });
		expect(trigger).toHaveAttribute('data-disabled');
		expect(trigger).toBeDisabled();
		expect(screen.getByTestId('item1')).not.toHaveAttribute('data-disabled');
	});

	it('does not toggle through toggle() or a click the model receives while only the trigger is disabled', async () => {
		const valueChange = vi.fn();
		const { view } = await setup(
			accordionOf(
				'(valueChange)="valueChange($event)"',
				itemOf(1, { trigger: '#trigger="brnAccordionTrigger" [disabled]="disabled"' }),
				`<button data-testid="outside" (click)="trigger.toggle()">outside</button>`,
			),
			{ valueChange, disabled: true },
		);
		const trigger = screen.getByRole('button', { name: 'Trigger 1' });
		fireEvent.click(screen.getByTestId('outside'));
		fireEvent.click(trigger);
		await settle(view.fixture);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(valueChange).not.toHaveBeenCalled();

		await view.rerender({ componentProperties: { disabled: false }, partialUpdate: true });
		fireEvent.click(screen.getByTestId('outside'));
		await settle(view.fixture);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(valueChange).toHaveBeenCalledTimes(1);
	});

	it('does not render the root value as data-value [acc-50]', async () => {
		await setup(
			accordionOf(
				`[value]="['a', 'b']" type="multiple"`,
				itemOf(1, { item: 'value="a"' }),
				itemOf(2, { item: 'value="b"' }),
			),
		);
		const elements = [
			screen.getByTestId('root'),
			...screen.getAllByRole('button'),
			...screen.getAllByRole('heading'),
			...screen.getAllByRole('region'),
			screen.getByTestId('item1'),
			screen.getByTestId('item2'),
		];
		for (const element of elements) expect(element).not.toHaveAttribute('data-value');
	});

	it('renders data-index on every trigger including the first [acc-51]', async () => {
		await setup(accordionOf('', itemOf(1), itemOf(2)));
		const triggers = two(screen.getAllByRole('button'));
		expect(triggers[0]).toHaveAttribute('data-index', '0');
		expect(triggers[1]).toHaveAttribute('data-index', '1');
		expect(screen.getByTestId('item1')).toHaveAttribute('data-index', '0');
		expect(screen.getByTestId('item2')).toHaveAttribute('data-index', '1');
		expect(two(screen.getAllByRole('heading'))[1]).toHaveAttribute('data-index', '1');
	});

	it('numbers the items in document order when one is added in front or they are reordered', async () => {
		const { view } = await setup(
			`<div brnAccordion>
				@for (name of names; track name) {
					<div brnAccordionItem [value]="name" [attr.data-testid]="name"></div>
				}
			</div>`,
			{ names: ['b', 'c'] },
		);
		const indexes = () => ['a', 'b', 'c'].map((name) => screen.queryByTestId(name)?.getAttribute('data-index') ?? null);
		expect(indexes()).toEqual([null, '0', '1']);
		await view.rerender({ componentProperties: { names: ['a', 'b', 'c'] }, partialUpdate: true });
		await settle(view.fixture);
		expect(indexes()).toEqual(['0', '1', '2']);
		await view.rerender({ componentProperties: { names: ['c', 'a', 'b'] }, partialUpdate: true });
		await settle(view.fixture);
		expect(indexes()).toEqual(['1', '2', '0']);
	});

	it('keeps data-panel-open instead of data-open [acc-52]', async () => {
		await setup(accordionOf(`[value]="['a']"`, itemOf(1, { item: 'value="a"' })));
		const trigger = screen.getByRole('button', { name: 'Trigger 1' });
		expect(trigger).toHaveAttribute('data-panel-open');
		expect(trigger).not.toHaveAttribute('data-open');
	});
});
