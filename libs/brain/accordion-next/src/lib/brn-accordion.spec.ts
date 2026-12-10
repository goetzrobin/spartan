import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnAccordionImports } from '../index';
import { BRN_ACCORDION_ROOT_KEPT_MOUNTED } from './brn-accordion-dom';
import { accordionOf, itemOf, PANEL_CONTENT_1, PANEL_CONTENT_2, settle, two } from './brn-accordion-testing.test';
import type { BrnAccordionItemChangeDetails, BrnAccordionValueChangeDetails } from './brn-accordion-token';

const imports = [...BrnAccordionImports];

async function setup(template: string, properties: Record<string, unknown> = {}) {
	const view = await render(template, { imports, componentProperties: properties });
	await settle(view.fixture);
	return { view, user: userEvent.setup() };
}

const cancelOpening = (details: BrnAccordionItemChangeDetails) => {
	if (details.opened) details.cancel();
};

describe('BrnAccordion', () => {
	it('warns when hiddenUntilFound overrides keepMounted={false} [acc-14]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		try {
			await setup(
				`<div brnAccordion hiddenUntilFound [keepMounted]="false">
					<div brnAccordionItem><div *brnAccordionPresence brnAccordionContent>Panel</div></div>
				</div>`,
			);
			expect(warn).toHaveBeenCalledWith(BRN_ACCORDION_ROOT_KEPT_MOUNTED);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(screen.getByText('Panel').getAttribute('hidden')).toBe('until-found');
		} finally {
			warn.mockRestore();
		}
	});

	describe('ARIA attributes', () => {
		it('renders correct ARIA attributes [acc-15]', async () => {
			await setup(accordionOf('[defaultValue]="[0]"', itemOf(1, { item: '[value]="0"' })));
			const trigger = screen.getByRole('button');
			const panel = screen.getByText(PANEL_CONTENT_1);
			expect(trigger).toHaveAttribute('aria-controls');
			expect(panel.getAttribute('id')).toBe(trigger.getAttribute('aria-controls'));
			expect(panel).toHaveAttribute('role', 'region');
			expect(trigger.getAttribute('id')).toBe(panel.getAttribute('aria-labelledby'));
			expect(trigger.id).toContain('brn-accordion-trigger-');
			expect(panel.id).toContain('brn-accordion-content-');
		});

		it('references manual panel id in trigger aria-controls [acc-16]', async () => {
			await setup(
				accordionOf('[defaultValue]="[0]"', itemOf(1, { item: '[value]="0"', panel: 'id="custom-panel-id"' })),
			);
			expect(screen.getByRole('button')).toHaveAttribute('aria-controls', 'custom-panel-id');
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('id', 'custom-panel-id');
		});

		it('references manual trigger id in panel aria-labelledby [acc-17]', async () => {
			await setup(
				accordionOf('[defaultValue]="[0]"', itemOf(1, { item: '[value]="0"', trigger: 'id="custom-trigger-id"' })),
			);
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('aria-labelledby', 'custom-trigger-id');
			expect(screen.getByRole('button')).toHaveAttribute('id', 'custom-trigger-id');
		});

		it('updates panel labeling when a manual trigger id is added or changed [acc-18]', async () => {
			const { view } = await setup(
				accordionOf('[defaultValue]="[0]"', itemOf(1, { item: '[value]="0"', trigger: '[id]="triggerId"' })),
				{ triggerId: undefined },
			);
			const trigger = screen.getByRole('button', { name: 'Trigger 1' });
			const panel = screen.getByText(PANEL_CONTENT_1);
			expect(trigger).toHaveAttribute('id');
			expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

			await view.rerender({ componentProperties: { triggerId: 'custom-trigger-id-1' }, partialUpdate: true });
			expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id-1');
			expect(trigger).toHaveAttribute('id', 'custom-trigger-id-1');

			await view.rerender({ componentProperties: { triggerId: 'custom-trigger-id-2' }, partialUpdate: true });
			expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id-2');
			expect(trigger).toHaveAttribute('id', 'custom-trigger-id-2');
		});

		it('restores panel labeling when a manual trigger id is removed [acc-19]', async () => {
			const { view } = await setup(
				accordionOf('[defaultValue]="[0]"', itemOf(1, { item: '[value]="0"', trigger: '[id]="triggerId"' })),
				{ triggerId: 'custom-trigger-id' },
			);
			const trigger = screen.getByRole('button', { name: 'Trigger 1' });
			const panel = screen.getByText(PANEL_CONTENT_1);
			expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id');

			await view.rerender({ componentProperties: { triggerId: undefined }, partialUpdate: true });
			expect(panel.getAttribute('aria-labelledby')).toMatch(/^brn-accordion-trigger-/);
			expect(trigger).toHaveAttribute('id', panel.getAttribute('aria-labelledby'));
		});

		it('unregisters generated part ids when the trigger or panel unmounts [acc-20]', async () => {
			const { view } = await setup(
				`<div brnAccordion [defaultValue]="[0]">
					<div brnAccordionItem [value]="0">
						<h3 brnAccordionHeader>
							@if (parts !== 'panel') {
								<button brnAccordionTrigger>Trigger 1</button>
							}
						</h3>
						@if (parts !== 'trigger') {
							<div brnAccordionContent>${PANEL_CONTENT_1}</div>
						}
					</div>
				</div>`,
				{ parts: 'both' },
			);
			const show = async (parts: 'both' | 'trigger' | 'panel') => {
				await view.rerender({ componentProperties: { parts }, partialUpdate: true });
				await settle(view.fixture);
			};

			await show('panel');
			expect(screen.getByText(PANEL_CONTENT_1)).not.toHaveAttribute('aria-labelledby');

			await show('both');
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute(
				'aria-labelledby',
				screen.getByRole('button', { name: 'Trigger 1' }).id,
			);

			await show('trigger');
			expect(screen.getByRole('button', { name: 'Trigger 1' })).not.toHaveAttribute('aria-controls');

			await show('both');
			expect(screen.getByRole('button', { name: 'Trigger 1' })).toHaveAttribute(
				'aria-controls',
				screen.getByText(PANEL_CONTENT_1).id,
			);
		});
	});

	describe('uncontrolled', () => {
		it('open state [acc-22]', async () => {
			const { user, view } = await setup(accordionOf('', itemOf(1)));
			const trigger = screen.getByRole('button');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);

			await user.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

			await user.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		});

		it('custom item value [acc-23]', async () => {
			await setup(
				accordionOf(
					`[defaultValue]="['first']"`,
					itemOf(1, { item: 'value="first"' }),
					itemOf(2, { item: 'value="second"' }),
				),
			);
			expect(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
		});
	});

	describe('controlled', () => {
		it('open state [acc-24]', async () => {
			const { view } = await setup(accordionOf('[value]="value"', itemOf(1, { item: '[value]="0"' })), {
				value: [],
			});
			const trigger = screen.getByRole('button');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);

			await view.rerender({ componentProperties: { value: [0] }, partialUpdate: true });
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

			await view.rerender({ componentProperties: { value: [] }, partialUpdate: true });
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		});

		it('custom item value [acc-25]', async () => {
			await setup(
				accordionOf(`[value]="['one']"`, itemOf(1, { item: 'value="one"' }), itemOf(2, { item: 'value="second"' })),
			);
			expect(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
		});
	});

	describe('prop: disabled', () => {
		it('can disable the whole accordion [acc-26]', async () => {
			await setup(
				accordionOf(
					'[defaultValue]="[0]" disabled',
					itemOf(1, { item: '[value]="0"' }),
					itemOf(2, { item: '[value]="1"' }),
				),
			);
			const [header1, header2] = two(screen.getAllByRole('heading'));
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			const all = [
				screen.getByTestId('root'),
				screen.getByTestId('item1'),
				header1,
				trigger1,
				screen.getByText(PANEL_CONTENT_1),
				screen.getByTestId('item2'),
				header2,
				trigger2,
			];
			for (const element of all) expect(element).toHaveAttribute('data-disabled');
		});

		it('can disable one accordion item [acc-27]', async () => {
			await setup(
				accordionOf(
					'[defaultValue]="[0]"',
					itemOf(1, { item: '[value]="0" disabled' }),
					itemOf(2, { item: '[value]="1"' }),
				),
			);
			const [header1, header2] = two(screen.getAllByRole('heading'));
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			for (const element of [screen.getByTestId('item1'), header1, trigger1, screen.getByText(PANEL_CONTENT_1)]) {
				expect(element).toHaveAttribute('data-disabled');
			}
			for (const element of [screen.getByTestId('item2'), header2, trigger2]) {
				expect(element).not.toHaveAttribute('data-disabled');
			}
		});

		const ignores = async (disabledPart: 'root' | 'item') => {
			const valueChange = vi.fn();
			const openedChange = vi.fn();
			const { user, view } = await setup(
				accordionOf(
					'[disabled]="rootDisabled" (valueChange)="valueChange($event)" (valueChangeDetails)="valueChange($event)"',
					itemOf(1, {
						item: '[value]="0" [disabled]="itemDisabled" (openedChange)="openedChange($event)" (openedChangeDetails)="openedChange($event)"',
						trigger: '[disabled]="false"',
					}),
					itemOf(2, { item: '[value]="1" (openedChange)="openedChange($event)"', trigger: '[disabled]="false"' }),
				),
				{ valueChange, openedChange, rootDisabled: disabledPart === 'root', itemDisabled: disabledPart === 'item' },
			);
			const [trigger1] = two(screen.getAllByRole('button'));
			await user.click(trigger1);
			fireEvent.click(trigger1);
			trigger1.focus();
			await user.keyboard('[Space]');
			await user.keyboard('[Enter]');
			await settle(view.fixture);

			expect(trigger1).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(valueChange).not.toHaveBeenCalled();
			expect(openedChange).not.toHaveBeenCalled();
		};
		it('does not toggle or fire callbacks when the root is disabled [acc-28]', () => ignores('root'));
		it('does not toggle or fire callbacks when the item is disabled [acc-28]', () => ignores('item'));
	});

	describe('keyboard interactions', () => {
		const toggles = async (key: 'Enter' | 'Space') => {
			const { user, view } = await setup(accordionOf('', itemOf(1)));
			const trigger = screen.getByRole('button');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);

			await user.keyboard('[Tab]');
			expect(trigger).toHaveFocus();
			await user.keyboard(`[${key}]`);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('data-panel-open');
			expect(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

			await user.keyboard(`[${key}]`);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
		};
		it('key: Enter toggles the Accordion open state with interactive triggers [acc-30]', () => toggles('Enter'));
		it('key: Space toggles the Accordion open state with interactive triggers [acc-30]', () => toggles('Space'));

		it('opens and closes on Space keyup when rendering interactive triggers [acc-31]', async () => {
			const openedChange = vi.fn();
			const { user, view } = await setup(
				accordionOf('', itemOf(1, { item: '(openedChange)="openedChange($event)"' })),
				{ openedChange },
			);
			const trigger = screen.getByRole('button');
			await user.keyboard('[Tab]');
			expect(trigger).toHaveFocus();

			await user.keyboard('[Space>]');
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBeInTheDocument();
			expect(openedChange).not.toHaveBeenCalled();

			await user.keyboard('[/Space]');
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.getByText(PANEL_CONTENT_1)).toBeInTheDocument();
			expect(openedChange).toHaveBeenCalledTimes(1);
			expect(openedChange).toHaveBeenLastCalledWith(true);

			await user.keyboard('[Space>]');
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(openedChange).toHaveBeenCalledTimes(1);

			await user.keyboard('[/Space]');
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBeInTheDocument();
			expect(openedChange).toHaveBeenCalledTimes(2);
			expect(openedChange).toHaveBeenLastCalledWith(false);
		});
	});

	describe('change details', () => {
		const cancelValue = () => vi.fn((details: BrnAccordionValueChangeDetails) => details.cancel());

		it('onOpenChange cancel() prevents opening while uncontrolled [acc-32]', async () => {
			const valueChange = vi.fn();
			const { view } = await setup(
				accordionOf(
					'(valueChange)="valueChange($event)" (valueChangeDetails)="valueChange($event)"',
					itemOf(1, { item: '[value]="0" (openedChangeDetails)="cancelOpening($event)"' }),
				),
				{ valueChange, cancelOpening },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('onValueChange cancel() prevents opening while uncontrolled [acc-33]', async () => {
			const details = cancelValue();
			const valueChange = vi.fn();
			const { view } = await setup(
				accordionOf(
					'(valueChangeDetails)="details($event)" (valueChange)="valueChange($event)"',
					itemOf(1, { item: '[value]="0"' }),
				),
				{ details, valueChange },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(details).toHaveBeenCalledTimes(1);
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('onValueChange cancel() prevents closing while uncontrolled [acc-34]', async () => {
			const details = cancelValue();
			const { view } = await setup(
				accordionOf('[defaultValue]="[0]" (valueChangeDetails)="details($event)"', itemOf(1, { item: '[value]="0"' })),
				{ details },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(details).toHaveBeenCalledOnce();
			expect(details.mock.lastCall?.[0].value).toEqual([]);
		});

		it('onOpenChange cancel() prevents onValueChange while controlled [acc-35]', async () => {
			const valueChange = vi.fn();
			const { view } = await setup(
				accordionOf(
					'[value]="[]" (valueChange)="valueChange($event)" (valueChangeDetails)="valueChange($event)"',
					itemOf(1, { item: '[value]="0" (openedChangeDetails)="cancelOpening($event)"' }),
				),
				{ valueChange, cancelOpening },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('onValueChange cancel() prevents opening while controlled [acc-36]', async () => {
			const details = cancelValue();
			const { view } = await setup(
				accordionOf('[(value)]="value" (valueChangeDetails)="details($event)"', itemOf(1, { item: '[value]="0"' })),
				{ details, value: [] },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(details).toHaveBeenCalledTimes(1);
			expect(view.fixture.componentInstance).toMatchObject({ value: [] });
		});

		it('onValueChange cancel() prevents opening while multiple [acc-37]', async () => {
			const details = cancelValue();
			const { view } = await setup(
				accordionOf('type="multiple" (valueChangeDetails)="details($event)"', itemOf(1, { item: '[value]="0"' })),
				{ details },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(details).toHaveBeenCalledTimes(1);
		});

		it('onValueChange cancel() prevents closing while multiple [acc-38]', async () => {
			const details = cancelValue();
			const { view } = await setup(
				accordionOf(
					'[defaultValue]="[0]" type="multiple" (valueChangeDetails)="details($event)"',
					itemOf(1, { item: '[value]="0"' }),
				),
				{ details },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
			expect(details).toHaveBeenCalledTimes(1);
		});

		it('keeps an array item value intact while multiple [acc-39]', async () => {
			const itemValue = ['section', 'details'];
			const valueChange = vi.fn();
			const { view } = await setup(
				accordionOf('type="multiple" (valueChange)="valueChange($event)"', itemOf(1, { item: '[value]="itemValue"' })),
				{ valueChange, itemValue },
			);
			const trigger = screen.getByRole('button');
			fireEvent.click(trigger);
			await settle(view.fixture);
			expect(valueChange.mock.calls[0]?.[0]).toEqual([itemValue]);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
		});
	});

	describe('prop: multiple', () => {
		it('multiple items can be open when `multiple = true` [acc-40]', async () => {
			const { user, view } = await setup(accordionOf('type="multiple"', itemOf(1), itemOf(2)));
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			expect(trigger1).not.toHaveAttribute('data-panel-open');
			expect(trigger2).not.toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);

			await user.click(trigger1);
			await user.click(trigger2);
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
			expect(trigger1).toHaveAttribute('data-panel-open');
			expect(trigger2).toHaveAttribute('data-panel-open');

			await user.click(trigger1);
			await settle(view.fixture);
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
			expect(trigger1).not.toHaveAttribute('data-panel-open');
			expect(trigger2).toHaveAttribute('data-panel-open');
		});

		it('when false only one item can be open [acc-41]', async () => {
			const { user, view } = await setup(accordionOf('type="single"', itemOf(1), itemOf(2)));
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);

			await user.click(trigger1);
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
			expect(trigger1).toHaveAttribute('data-panel-open');

			await user.click(trigger2);
			await settle(view.fixture);
			expect(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
			expect(trigger2).toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
			expect(trigger1).not.toHaveAttribute('data-panel-open');
		});
	});

	describe('prop: onValueChange', () => {
		it('default item value [acc-42]', async () => {
			const details = vi.fn();
			const valueChange = vi.fn();
			const { user, view } = await setup(
				accordionOf(
					'type="multiple" (valueChangeDetails)="details($event)" (valueChange)="valueChange($event)"',
					itemOf(1, { item: '[value]="0"' }),
					itemOf(2, { item: '[value]="1"' }),
				),
				{ details, valueChange },
			);
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			expect(valueChange).not.toHaveBeenCalled();

			await user.click(trigger1);
			await settle(view.fixture);
			expect(valueChange).toHaveBeenCalledTimes(1);
			expect(valueChange.mock.lastCall?.[0]).toEqual([0]);
			expect(details.mock.lastCall?.[0].value).toEqual([0]);
			expect(details.mock.lastCall?.[0].reason).toBe('trigger-press');
			expect(details.mock.lastCall?.[0].event).toBeInstanceOf(MouseEvent);

			trigger2.focus();
			await user.keyboard('[Space]');
			await settle(view.fixture);
			expect(valueChange).toHaveBeenCalledTimes(2);
			expect(valueChange.mock.lastCall?.[0]).toEqual([0, 1]);
			expect(details.mock.lastCall?.[0].reason).toBe('trigger-press');
			expect(details.mock.lastCall?.[0].event.type).toBe('click');
		});

		it('custom item value [acc-43]', async () => {
			const valueChange = vi.fn();
			const { user } = await setup(
				accordionOf(
					'type="multiple" (valueChange)="valueChange($event)"',
					itemOf(1, { item: 'value="one"' }),
					itemOf(2, { item: 'value="two"' }),
				),
				{ valueChange },
			);
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			await user.click(trigger2);
			expect(valueChange).toHaveBeenCalledTimes(1);
			expect(valueChange.mock.calls[0]?.[0]).toEqual(['two']);

			await user.click(trigger1);
			expect(valueChange).toHaveBeenCalledTimes(2);
			expect(valueChange.mock.calls[1]?.[0]).toEqual(['two', 'one']);
		});

		it('`multiple` is false [acc-44]', async () => {
			const valueChange = vi.fn();
			const { user } = await setup(
				accordionOf(
					'(valueChange)="valueChange($event)"',
					itemOf(1, { item: 'value="one"' }),
					itemOf(2, { item: 'value="two"' }),
				),
				{ valueChange },
			);
			const [trigger1, trigger2] = two(screen.getAllByRole('button'));
			await user.click(trigger1);
			expect(valueChange).toHaveBeenCalledTimes(1);
			expect(valueChange.mock.calls[0]?.[0]).toEqual(['one']);

			await user.click(trigger2);
			expect(valueChange).toHaveBeenCalledTimes(2);
			expect(valueChange.mock.calls[1]?.[0]).toEqual(['two']);
		});
	});
});
