import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnAccordionImports } from '../index';
import { addStyles, allowMotion, fireBeforeMatch, settle, two } from './brn-accordion-testing.test';

const imports = [...BrnAccordionImports];

const TEMPLATE = `
	<div
		data-testid="accordion"
		brnAccordion
		[type]="type"
		[orientation]="orientation"
		[collapsible]="collapsible"
		[disabled]="accordionDisabled"
		[hiddenUntilFound]="hiddenUntilFound"
		[(value)]="value"
		(valueChange)="valueChange($event)"
	>
		<div data-testid="accordion-item" brnAccordionItem value="item-1" [disabled]="itemDisabled">
			<button data-testid="accordion-trigger" brnAccordionTrigger>Header 1</button>
			<div data-testid="accordion-content" brnAccordionContent>Content 1</div>
		</div>
		<div data-testid="accordion-item" brnAccordionItem value="item-2">
			<button data-testid="accordion-trigger" brnAccordionTrigger>Header 2</button>
			<div data-testid="accordion-content" brnAccordionContent>Content 2</div>
		</div>
	</div>`;

async function renderTemplate(properties: Record<string, unknown> = {}) {
	const view = await render(TEMPLATE, {
		imports,
		componentProperties: {
			type: 'single',
			collapsible: true,
			orientation: 'vertical',
			accordionDisabled: false,
			itemDisabled: false,
			hiddenUntilFound: false,
			value: undefined,
			valueChange: vi.fn(),
			...properties,
		},
	});
	await settle(view.fixture);
	return {
		view,
		accordion: screen.getByTestId('accordion'),
		items: two(screen.getAllByTestId('accordion-item')),
		triggers: two(screen.getAllByTestId('accordion-trigger')),
		content: two(screen.getAllByTestId('accordion-content')),
	};
}

const LOCKED = { value: ['item-1'], collapsible: false };

describe('BrnAccordion, the ng-primitives behaviour', () => {
	const oriented = async (orientation: 'vertical' | 'horizontal') => {
		const { accordion, items, triggers, content } = await renderTemplate({ orientation });
		expect(accordion).toHaveAttribute('data-orientation', orientation);
		for (const element of [...items, ...triggers, ...content]) {
			expect(element).toHaveAttribute('data-orientation', orientation);
		}
	};
	it('should set the orientation to vertical [ngacc-6]', () => oriented('vertical'));
	it('should set the orientation to horizontal [ngacc-7]', () => oriented('horizontal'));

	it('should have collapsed panels by default [ngacc-8, ngacc-1]', async () => {
		const { triggers, items, content } = await renderTemplate();
		for (const trigger of triggers) expect(trigger).not.toHaveAttribute('data-panel-open');
		for (const element of [...items, ...content]) expect(element).not.toHaveAttribute('data-open');
	});

	it('should expand the panel when a value is set [ngacc-9]', async () => {
		const { triggers } = await renderTemplate({ value: ['item-1'] });
		expect(triggers[0]).toHaveAttribute('data-panel-open');
		expect(triggers[1]).not.toHaveAttribute('data-panel-open');
	});

	it('should toggle the item when a trigger is clicked [ngacc-10, ngacc-2, ngacc-3]', async () => {
		const valueChange = vi.fn();
		const { triggers, view } = await renderTemplate({ valueChange });
		fireEvent.click(triggers[0]);
		view.fixture.detectChanges();
		expect(valueChange).toHaveBeenCalledWith(['item-1']);
		expect(triggers[0]).toHaveAttribute('data-panel-open');
		expect(triggers[1]).not.toHaveAttribute('data-panel-open');

		fireEvent.click(triggers[1]);
		view.fixture.detectChanges();
		expect(valueChange).toHaveBeenCalledWith(['item-2']);
		expect(triggers[0]).not.toHaveAttribute('data-panel-open');
		expect(triggers[1]).toHaveAttribute('data-panel-open');
	});

	it('should not toggle the item when the item is disabled [ngacc-11]', async () => {
		const valueChange = vi.fn();
		const { triggers, view } = await renderTemplate({ itemDisabled: true, valueChange });
		fireEvent.click(triggers[0]);
		view.fixture.detectChanges();
		expect(valueChange).not.toHaveBeenCalled();
		expect(triggers[0]).not.toHaveAttribute('data-panel-open');
	});

	it('should not toggle the item when the accordion is disabled [ngacc-12]', async () => {
		const valueChange = vi.fn();
		const { triggers, view } = await renderTemplate({ accordionDisabled: true, valueChange });
		fireEvent.click(triggers[0]);
		view.fixture.detectChanges();
		expect(valueChange).not.toHaveBeenCalled();
		expect(triggers[0]).not.toHaveAttribute('data-panel-open');
	});

	it('should collapse the panel when the trigger is clicked again [ngacc-13, ngacc-4]', async () => {
		const valueChange = vi.fn();
		const { triggers, view } = await renderTemplate({ value: ['item-1'], valueChange });
		fireEvent.click(triggers[0]);
		view.fixture.detectChanges();
		expect(valueChange).toHaveBeenCalledWith([]);
		expect(triggers[0]).not.toHaveAttribute('data-panel-open');
	});

	it('should not collapse the panel when the trigger is clicked again and the accordion is not collapsible [ngacc-14, ngacc-5]', async () => {
		const valueChange = vi.fn();
		const { triggers, view } = await renderTemplate({ ...LOCKED, valueChange });
		fireEvent.click(triggers[0]);
		view.fixture.detectChanges();
		expect(valueChange).not.toHaveBeenCalled();
		expect(triggers[0]).toHaveAttribute('data-panel-open');
	});

	it('should expand multiple items when the type is multiple [ngacc-15]', async () => {
		const { triggers, view } = await renderTemplate({ type: 'multiple' });
		fireEvent.click(triggers[0]);
		fireEvent.click(triggers[1]);
		view.fixture.detectChanges();
		expect(triggers[0]).toHaveAttribute('data-panel-open');
		expect(triggers[1]).toHaveAttribute('data-panel-open');
	});

	it('should collapse multiple items when the type is multiple [ngacc-16]', async () => {
		const { triggers, view } = await renderTemplate({ type: 'multiple', value: ['item-1', 'item-2'] });
		fireEvent.click(triggers[0]);
		fireEvent.click(triggers[1]);
		view.fixture.detectChanges();
		expect(triggers[0]).not.toHaveAttribute('data-panel-open');
		expect(triggers[1]).not.toHaveAttribute('data-panel-open');
	});

	it('should set a unique id for each trigger [ngacc-17]', async () => {
		const { triggers } = await renderTemplate();
		expect(triggers[0].id).toMatch(/^brn-accordion-trigger-/);
		expect(triggers[1].id).toMatch(/^brn-accordion-trigger-/);
		expect(triggers[0].id).not.toBe(triggers[1].id);
	});

	it('should set the data-open attributes on the trigger elements [ngacc-18]', async () => {
		const { triggers } = await renderTemplate({ value: ['item-1'] });
		expect(triggers[0]).toHaveAttribute('data-panel-open');
		expect(triggers[0]).toHaveAttribute('data-state', 'open');
		expect(triggers[1]).not.toHaveAttribute('data-panel-open');
		expect(triggers[1]).toHaveAttribute('data-state', 'closed');
	});

	it('should set the data-open attributes on the item elements [ngacc-19]', async () => {
		const { items } = await renderTemplate({ value: ['item-1'] });
		expect(items[0]).toHaveAttribute('data-open');
		expect(items[0]).toHaveAttribute('data-state', 'open');
		expect(items[1]).not.toHaveAttribute('data-open');
		expect(items[1]).toHaveAttribute('data-closed');
	});

	it('should set the data-open attributes on the content elements [ngacc-20]', async () => {
		const { content } = await renderTemplate({ value: ['item-1'] });
		expect(content[0]).toHaveAttribute('data-open');
		expect(content[0]).toHaveAttribute('data-state', 'open');
		expect(content[1]).not.toHaveAttribute('data-open');
		expect(content[1]).toHaveAttribute('data-closed');
	});

	it('should set the data-disabled attribute on the trigger elements [ngacc-21]', async () => {
		const { triggers } = await renderTemplate({ itemDisabled: true });
		expect(triggers[0]).toHaveAttribute('data-disabled');
		expect(triggers[1]).not.toHaveAttribute('data-disabled');
	});

	it('should set aria-disabled on the open trigger when the accordion is not collapsible [ngacc-24]', async () => {
		const { triggers, view } = await renderTemplate(LOCKED);
		expect(triggers[0]).toHaveAttribute('aria-disabled', 'true');
		expect(triggers[0]).not.toHaveAttribute('data-disabled');
		expect(triggers[1]).not.toHaveAttribute('aria-disabled');

		fireEvent.click(triggers[1]);
		view.fixture.detectChanges();
		expect(triggers[0]).not.toHaveAttribute('aria-disabled');
		expect(triggers[1]).toHaveAttribute('aria-disabled', 'true');
	});

	it.each([
		['the accordion is collapsible', { type: 'single', collapsible: true, value: ['item-1'] }],
		['the type is multiple', { type: 'multiple', collapsible: false, value: ['item-1'] }],
	])('should not set aria-disabled on the open trigger when %s [ngacc-25]', async (_, properties) => {
		const { triggers } = await renderTemplate(properties);
		expect(triggers[0]).not.toHaveAttribute('aria-disabled');
	});

	it('should keep the open item open when its locked trigger is clicked [ngacc-26]', async () => {
		const { triggers, view } = await renderTemplate(LOCKED);
		fireEvent.click(triggers[0]);
		view.fixture.detectChanges();
		expect(triggers[0]).toHaveAttribute('data-panel-open');
		expect(triggers[0]).toHaveAttribute('aria-disabled', 'true');
	});

	it.each([
		['Enter', '{Enter}'],
		['Space', ' '],
	])('should keep the open item open when %s is pressed on its locked trigger [ngacc-27]', async (_, key) => {
		const { triggers, view } = await renderTemplate(LOCKED);
		triggers[0].focus();
		await userEvent.keyboard(key);
		view.fixture.detectChanges();
		expect(triggers[0]).toHaveAttribute('data-panel-open');
		expect(triggers[0]).toHaveAttribute('aria-disabled', 'true');
	});

	it('should keep the locked trigger focusable [ngacc-28]', async () => {
		const { triggers } = await renderTemplate(LOCKED);
		triggers[0].focus();
		expect(triggers[0]).not.toHaveAttribute('disabled');
		expect(triggers[0]).toHaveFocus();
	});

	it('should set the data-disabled attribute on the item elements [ngacc-33]', async () => {
		const { items } = await renderTemplate({ itemDisabled: true });
		expect(items[0]).toHaveAttribute('data-disabled');
		expect(items[1]).not.toHaveAttribute('data-disabled');
	});

	it('should set a unique id for each content element [ngacc-34]', async () => {
		const { content } = await renderTemplate();
		expect(content[0].id).toMatch(/^brn-accordion-content-/);
		expect(content[1].id).toMatch(/^brn-accordion-content-/);
		expect(content[0].id).not.toBe(content[1].id);
	});

	it('should set the aria-labelledby attribute on the content elements [ngacc-35]', async () => {
		const { content, triggers } = await renderTemplate();
		expect(content[0].getAttribute('aria-labelledby')).toBe(triggers[0].id);
		expect(content[1].getAttribute('aria-labelledby')).toBe(triggers[1].id);
	});

	it('should set the aria-controls attribute on the trigger elements [ngacc-36]', async () => {
		const { content, triggers } = await renderTemplate({ type: 'multiple', value: ['item-1', 'item-2'] });
		expect(triggers[0].getAttribute('aria-controls')).toBe(content[0].id);
		expect(triggers[1].getAttribute('aria-controls')).toBe(content[1].id);
	});

	it('should set the aria-expanded attribute on the trigger elements [ngacc-37]', async () => {
		const { triggers } = await renderTemplate({ value: ['item-1'] });
		expect(triggers[0]).toHaveAttribute('aria-expanded', 'true');
		expect(triggers[1]).toHaveAttribute('aria-expanded', 'false');
	});

	describe('data-enter and data-exit attributes', () => {
		const restores: (() => void)[] = [];
		afterEach(() => {
			for (const restore of restores.splice(0)) restore();
		});

		it('should not set data-enter or data-exit on initial render [ngacc-38]', async () => {
			const { content } = await renderTemplate({ value: ['item-1'] });
			for (const element of content) {
				expect(element).not.toHaveAttribute('data-enter');
				expect(element).not.toHaveAttribute('data-exit');
			}
		});

		it('should set data-enter when item opens via user interaction [ngacc-39]', async () => {
			const { content, triggers, view } = await renderTemplate();
			fireEvent.click(triggers[0]);
			view.fixture.detectChanges();
			expect(content[0]).toHaveAttribute('data-enter');
			expect(content[0]).not.toHaveAttribute('data-exit');
			await settle(view.fixture);
			expect(content[0]).not.toHaveAttribute('data-enter');
		});

		it('should set data-exit when item closes via user interaction [ngacc-40]', async () => {
			restores.push(
				allowMotion(),
				addStyles(`
					[brnAccordionContent] { overflow: hidden; height: var(--accordion-panel-height); transition: height 100ms linear; }
					[brnAccordionContent][data-starting-style], [brnAccordionContent][data-ending-style] { height: 0; }
				`),
			);
			const { content, triggers, view } = await renderTemplate({ value: ['item-1'] });
			fireEvent.click(triggers[0]);
			view.fixture.detectChanges();
			expect(content[0]).toHaveAttribute('data-exit');
			expect(content[0]).not.toHaveAttribute('data-enter');
			await waitFor(() => expect(content[0]).toHaveAttribute('hidden'));
			expect(content[0]).not.toHaveAttribute('data-exit');
		});
	});

	describe('content size CSS variables', () => {
		const variable = (element: HTMLElement, name: string) => element.style.getPropertyValue(name);

		it('should set --ngp-accordion-content-height when item is open [ngacc-41]', async () => {
			const { content } = await renderTemplate({ value: ['item-1'] });
			await waitFor(() => {
				expect(variable(content[0], '--brn-accordion-content-height')).not.toBe('');
				expect(variable(content[0], '--brn-accordion-content-height')).not.toBe('0px');
			});
		});

		it('should not set --ngp-accordion-content-height for closed items [ngacc-42]', async () => {
			const { content } = await renderTemplate({ value: ['item-1'] });
			expect(variable(content[1], '--brn-accordion-content-height')).toBe('');
			expect(variable(content[1], '--accordion-panel-height')).toBe('auto');
		});

		it('should not set --ngp-accordion-content-height when item is in a hidden container [ngacc-43]', async () => {
			const view = await render(
				`<div style="display: none">
					<div brnAccordion [value]="['item-1']">
						<div brnAccordionItem value="item-1">
							<button brnAccordionTrigger>Header 1</button>
							<div data-testid="accordion-content" brnAccordionContent>Content 1</div>
						</div>
					</div>
				</div>`,
				{ imports },
			);
			await settle(view.fixture);
			expect(variable(screen.getByTestId('accordion-content'), '--brn-accordion-content-height')).toBe('');
		});

		it('should set --ngp-accordion-content-width when item is open [ngacc-44]', async () => {
			const { content } = await renderTemplate({ orientation: 'horizontal', value: ['item-1'] });
			await waitFor(() => {
				expect(variable(content[0], '--brn-accordion-content-width')).not.toBe('');
				expect(variable(content[0], '--brn-accordion-content-width')).not.toBe('0px');
			});
		});

		it('should not set --ngp-accordion-content-width for closed items [ngacc-45]', async () => {
			const { content } = await renderTemplate({ orientation: 'horizontal', value: ['item-1'] });
			expect(variable(content[1], '--brn-accordion-content-width')).toBe('');
		});
	});

	describe('keyboard interaction', () => {
		const toggles = async (key: string) => {
			const valueChange = vi.fn();
			const { triggers, view } = await renderTemplate({ valueChange });
			triggers[0].focus();
			await userEvent.keyboard(key);
			view.fixture.detectChanges();
			expect(valueChange).toHaveBeenCalledWith(['item-1']);
			expect(triggers[0]).toHaveAttribute('data-panel-open');
		};
		it('should toggle the item when Enter is pressed on a focused trigger [ngacc-46]', () => toggles('{Enter}'));
		it('should toggle the item when Space is pressed on a focused trigger [ngacc-47]', () => toggles(' '));
	});

	describe('find-in-page (hidden until-found + beforematch)', () => {
		it('should mark a collapsed panel as hidden="until-found" [ngacc-48]', async () => {
			const { content } = await renderTemplate({ hiddenUntilFound: true, value: ['item-1'] });
			expect(content[1]).toHaveAttribute('hidden', 'until-found');
			expect(content[0]).not.toHaveAttribute('hidden');
		});

		it('should open the item when the browser fires beforematch on its content [ngacc-49]', async () => {
			const valueChange = vi.fn();
			const { content, triggers, view } = await renderTemplate({ hiddenUntilFound: true, valueChange });
			fireBeforeMatch(content[0]);
			view.fixture.detectChanges();
			expect(valueChange).toHaveBeenCalledWith(['item-1']);
			expect(triggers[0]).toHaveAttribute('data-panel-open');
			expect(content[0]).not.toHaveAttribute('hidden');
			expect(content[1]).toHaveAttribute('hidden', 'until-found');
		});

		const stays = async (properties: Record<string, unknown>) => {
			const valueChange = vi.fn();
			const { content, triggers, view } = await renderTemplate({ hiddenUntilFound: true, valueChange, ...properties });
			fireBeforeMatch(content[0]);
			content[0].removeAttribute('hidden');
			view.fixture.detectChanges();
			expect(valueChange).not.toHaveBeenCalled();
			expect(triggers[0]).not.toHaveAttribute('data-panel-open');
			await waitFor(() => expect(content[0]).toHaveAttribute('hidden', 'until-found'));
		};
		it('should not open a disabled item on beforematch [ngacc-50]', () => stays({ itemDisabled: true }));
		it('should not open an item on beforematch when the accordion is disabled [ngacc-51]', () =>
			stays({ accordionDisabled: true }));
	});

	it('should set role="region" on the content elements [ngacc-52]', async () => {
		const { content } = await renderTemplate();
		for (const element of content) expect(element).toHaveAttribute('role', 'region');
	});

	describe('controlled and uncontrolled value', () => {
		it('should round-trip a two-way [(ngpAccordionValue)] binding on click [ngacc-53]', async () => {
			const { triggers, view } = await renderTemplate({ value: [] });
			fireEvent.click(triggers[0]);
			view.fixture.detectChanges();
			expect(view.fixture.componentInstance).toMatchObject({ value: ['item-1'] });
			expect(triggers[0]).toHaveAttribute('data-panel-open');

			fireEvent.click(triggers[0]);
			view.fixture.detectChanges();
			expect(view.fixture.componentInstance).toMatchObject({ value: [] });
			expect(triggers[0]).not.toHaveAttribute('data-panel-open');
		});

		it('should open and close on click when value is uncontrolled [ngacc-54]', async () => {
			const view = await render(
				`<div brnAccordion>
					<div brnAccordionItem value="item-1">
						<button data-testid="trigger-1" brnAccordionTrigger>Header 1</button>
						<div brnAccordionContent>Content 1</div>
					</div>
				</div>`,
				{ imports },
			);
			const trigger = screen.getByTestId('trigger-1');
			fireEvent.click(trigger);
			view.fixture.detectChanges();
			expect(trigger).toHaveAttribute('data-panel-open');
			fireEvent.click(trigger);
			view.fixture.detectChanges();
			expect(trigger).not.toHaveAttribute('data-panel-open');
		});
	});
});
