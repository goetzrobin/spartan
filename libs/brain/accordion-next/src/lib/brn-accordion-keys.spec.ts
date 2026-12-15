import type { Provider } from '@angular/core';
import { provideBrnTextDirection } from '@spartan-ng/brain/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';
import { BRN_ACCORDION_KEYS, BRN_ACCORDION_PAGE_STEP } from './model/brn-accordion-keys';

const imports = [...BrnAccordionImports];

interface Part {
	readonly item?: string;
	readonly trigger?: string;
	readonly content?: string;
}

function itemsOf(parts: readonly Part[]): string {
	return parts
		.map(
			(part, index) => `
		<div brnAccordionItem ${part.item ?? ''}>
			<h3 brnAccordionHeader><button brnAccordionTrigger ${part.trigger ?? ''}>Trigger ${index + 1}</button></h3>
			<div brnAccordionContent>${part.content ?? `Panel ${index + 1}`}</div>
		</div>`,
		)
		.join('');
}

function accordion(root: string, parts: readonly Part[] = [{}, {}, {}]): string {
	return `<div brnAccordion data-testid="root" ${root}>${itemsOf(parts)}</div>`;
}

async function setup(template: string, properties: Record<string, unknown> = {}, providers: Provider[] = []) {
	const view = await render(template, { imports, componentProperties: properties, providers });
	await settle(view.fixture);
	return { view, user: userEvent.setup() };
}

function trigger(index: number): HTMLElement {
	return screen.getByRole('button', { name: `Trigger ${index}` });
}

function prevented(element: HTMLElement, key: string, init: KeyboardEventInit = {}): boolean {
	return !fireEvent.keyDown(element, { key, ...init });
}

describe('BrnAccordion arrow key navigation', () => {
	it('is off by default: no key moves focus or is prevented [ng-acc-18]', async () => {
		const { user } = await setup(accordion(''));
		trigger(2).focus();
		for (const key of BRN_ACCORDION_KEYS) {
			await user.keyboard(`{${key}}`);
			expect(trigger(2)).toHaveFocus();
			expect(prevented(trigger(2), key)).toBe(false);
		}
		expect(screen.getByTestId('root').querySelectorAll('[brnaccordionitem][data-open]')).toHaveLength(0);
	});

	it('ArrowDown and ArrowUp move focus between the triggers and wrap [ng-acc-19]', async () => {
		const { user } = await setup(accordion('arrowKeyNavigation'));
		trigger(1).focus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(2)).toHaveFocus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(3)).toHaveFocus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(1)).toHaveFocus();
		await user.keyboard('{ArrowUp}');
		expect(trigger(3)).toHaveFocus();
		await user.keyboard('{ArrowUp}');
		expect(trigger(2)).toHaveFocus();
		expect(screen.getByTestId('root').querySelectorAll('[brnaccordionitem][data-open]')).toHaveLength(0);
	});

	it('Home moves to the first trigger and End to the last [ng-acc-20]', async () => {
		const { user } = await setup(accordion('arrowKeyNavigation'));
		trigger(2).focus();
		await user.keyboard('{End}');
		expect(trigger(3)).toHaveFocus();
		await user.keyboard('{End}');
		expect(trigger(3)).toHaveFocus();
		await user.keyboard('{Home}');
		expect(trigger(1)).toHaveFocus();
		await user.keyboard('{Home}');
		expect(trigger(1)).toHaveFocus();
	});

	it('PageDown and PageUp move ten triggers, stopping at the ends [ng-acc-21]', async () => {
		const count = BRN_ACCORDION_PAGE_STEP + 2;
		const { user } = await setup(
			accordion(
				'arrowKeyNavigation',
				Array.from({ length: count }, () => ({})),
			),
		);
		trigger(1).focus();
		await user.keyboard('{PageDown}');
		expect(trigger(1 + BRN_ACCORDION_PAGE_STEP)).toHaveFocus();
		await user.keyboard('{PageDown}');
		expect(trigger(count)).toHaveFocus();
		await user.keyboard('{PageUp}');
		expect(trigger(count - BRN_ACCORDION_PAGE_STEP)).toHaveFocus();
		await user.keyboard('{PageUp}');
		expect(trigger(1)).toHaveFocus();
	});

	it('a horizontal accordion moves with ArrowRight and ArrowLeft, and a vertical one ignores them [ng-acc-22]', async () => {
		const { view, user } = await setup(accordion('arrowKeyNavigation [orientation]="orientation"'), {
			orientation: 'horizontal',
		});
		trigger(1).focus();
		await user.keyboard('{ArrowRight}');
		expect(trigger(2)).toHaveFocus();
		await user.keyboard('{ArrowLeft}{ArrowLeft}');
		expect(trigger(3)).toHaveFocus();
		await user.keyboard('{ArrowDown}{ArrowUp}');
		expect(trigger(3)).toHaveFocus();
		expect(prevented(trigger(3), 'ArrowDown')).toBe(false);
		await user.keyboard('{Home}');
		expect(trigger(1)).toHaveFocus();

		await view.rerender({ componentProperties: { orientation: 'vertical' }, partialUpdate: true });
		await user.keyboard('{ArrowRight}{ArrowLeft}');
		expect(trigger(1)).toHaveFocus();
		expect(prevented(trigger(1), 'ArrowRight')).toBe(false);
		await user.keyboard('{ArrowDown}');
		expect(trigger(2)).toHaveFocus();
	});

	it('a horizontal accordion follows the text direction: right to left, ArrowLeft is next [ng-acc-23]', async () => {
		const { user } = await setup(
			`<div dir="rtl">${accordion('arrowKeyNavigation orientation="horizontal"')}</div>
			<div dir="rtl">${accordion('arrowKeyNavigation aria-label="vertical"')}</div>`,
		);
		const [first, second, third] = screen.getAllByRole('button').slice(0, 3);
		first?.focus();
		await user.keyboard('{ArrowLeft}');
		expect(second).toHaveFocus();
		await user.keyboard('{ArrowLeft}');
		expect(third).toHaveFocus();
		await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
		expect(third).toHaveFocus();
		await user.keyboard('{Home}');
		expect(first).toHaveFocus();

		const [top, below] = screen.getAllByRole('button').slice(3);
		top?.focus();
		await user.keyboard('{ArrowDown}');
		expect(below).toHaveFocus();
	});

	it('takes the text direction from provideBrnTextDirection when it is provided [ng-acc-23]', async () => {
		const { user } = await setup(accordion('arrowKeyNavigation orientation="horizontal"'), {}, [
			provideBrnTextDirection('rtl'),
		]);
		trigger(1).focus();
		await user.keyboard('{ArrowLeft}');
		expect(trigger(2)).toHaveFocus();
		await user.keyboard('{ArrowRight}{ArrowRight}');
		expect(trigger(3)).toHaveFocus();
	});

	it('skips a disabled item and a disabled trigger [ng-acc-24]', async () => {
		const { view, user } = await setup(
			accordion('arrowKeyNavigation', [
				{ item: 'disabled' },
				{},
				{ trigger: '[disabled]="second"' },
				{},
				{ item: 'disabled' },
			]),
			{ second: true },
		);
		trigger(2).focus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(4)).toHaveFocus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(2)).toHaveFocus();
		await user.keyboard('{ArrowUp}');
		expect(trigger(4)).toHaveFocus();
		await user.keyboard('{Home}');
		expect(trigger(2)).toHaveFocus();
		await user.keyboard('{End}');
		expect(trigger(4)).toHaveFocus();
		await user.keyboard('{PageUp}');
		expect(trigger(2)).toHaveFocus();
		await user.keyboard('{PageDown}');
		expect(trigger(4)).toHaveFocus();

		await view.rerender({ componentProperties: { second: false }, partialUpdate: true });
		await user.keyboard('{ArrowUp}');
		expect(trigger(3)).toHaveFocus();
	});

	it('stays on the only enabled trigger, and still prevents the default [ng-acc-24]', async () => {
		const { user } = await setup(accordion('arrowKeyNavigation', [{ item: 'disabled' }, {}, { item: 'disabled' }]));
		trigger(2).focus();
		await user.keyboard('{ArrowDown}{ArrowUp}{Home}{End}');
		expect(trigger(2)).toHaveFocus();
		expect(prevented(trigger(2), 'ArrowDown')).toBe(true);
	});

	it('moves focus only: every trigger stays a tab stop and nothing opens [ng-acc-25]', async () => {
		const { user } = await setup(
			accordion(`arrowKeyNavigation [defaultValue]="['third']"`, [{}, {}, { item: 'value="third"' }]) +
				'<button>After</button>',
		);
		trigger(1).focus();
		await user.keyboard('{ArrowDown}');
		for (const index of [1, 2, 3]) {
			expect(trigger(index)).not.toHaveAttribute('tabindex');
			expect(trigger(index).tabIndex).toBe(0);
		}
		expect(trigger(1)).toHaveAttribute('aria-expanded', 'false');
		expect(trigger(2)).toHaveAttribute('aria-expanded', 'false');
		expect(trigger(3)).toHaveAttribute('aria-expanded', 'true');
		await user.tab({ shift: true });
		expect(trigger(1)).toHaveFocus();
		await user.tab();
		await user.tab();
		expect(trigger(3)).toHaveFocus();
		await user.tab();
		expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('leaves keys alone inside a panel, in a field or on a button, and in a nested accordion [ng-acc-26]', async () => {
		const inner = `<div brnAccordion arrowKeyNavigation>
			<div brnAccordionItem><h4 brnAccordionHeader><button brnAccordionTrigger>Inner 1</button></h4></div>
			<div brnAccordionItem><h4 brnAccordionHeader><button brnAccordionTrigger>Inner 2</button></h4></div>
		</div>`;
		const { user } = await setup(
			accordion('arrowKeyNavigation [defaultValue]="[0, 1]" type="multiple"', [
				{ item: '[value]="0"', content: '<input aria-label="Name" value="abc" /><button>Inside</button>' },
				{ item: '[value]="1"', content: inner },
				{},
			]),
		);
		const field = screen.getByRole('textbox', { name: 'Name' });
		field.focus();
		for (const key of BRN_ACCORDION_KEYS) {
			expect(prevented(field, key)).toBe(false);
			expect(field).toHaveFocus();
		}
		const inside = screen.getByRole('button', { name: 'Inside' });
		inside.focus();
		for (const key of BRN_ACCORDION_KEYS) {
			await user.keyboard(`{${key}}`);
			expect(inside).toHaveFocus();
			expect(prevented(inside, key)).toBe(false);
		}
		const [innerFirst, innerSecond] = [
			screen.getByRole('button', { name: 'Inner 1' }),
			screen.getByRole('button', { name: 'Inner 2' }),
		];
		innerFirst.focus();
		await user.keyboard('{ArrowDown}');
		expect(innerSecond).toHaveFocus();
		await user.keyboard('{ArrowDown}');
		expect(innerFirst).toHaveFocus();
		await user.keyboard('{End}');
		expect(innerSecond).toHaveFocus();
	});

	it('leaves a key with a modifier, and a key another handler has prevented, alone [ng-acc-26]', async () => {
		const { view } = await setup(accordion('arrowKeyNavigation'));
		const stop = (event: KeyboardEvent) => {
			if (event.key === 'End') event.preventDefault();
		};
		screen.getByTestId('root').addEventListener('keydown', stop, true);
		trigger(1).focus();
		for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
			expect(prevented(trigger(1), 'ArrowDown', { [modifier]: true })).toBe(false);
			expect(trigger(1)).toHaveFocus();
		}
		fireEvent.keyDown(trigger(1), { key: 'End' });
		await settle(view.fixture);
		expect(trigger(1)).toHaveFocus();
		expect(prevented(trigger(1), 'ArrowDown')).toBe(true);
		expect(trigger(2)).toHaveFocus();
	});

	it('can be turned on and off while the accordion is shown [ng-acc-27]', async () => {
		const { view, user } = await setup(accordion('[arrowKeyNavigation]="keys"'), { keys: false });
		trigger(1).focus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(1)).toHaveFocus();

		await view.rerender({ componentProperties: { keys: true }, partialUpdate: true });
		await user.keyboard('{ArrowDown}');
		expect(trigger(2)).toHaveFocus();

		await view.rerender({ componentProperties: { keys: false }, partialUpdate: true });
		await user.keyboard('{ArrowDown}{Home}');
		expect(trigger(2)).toHaveFocus();
	});

	it('prevents the default of the keys it handles, so the page does not scroll, and of no other [ng-acc-28]', async () => {
		await setup(accordion('arrowKeyNavigation'));
		trigger(1).focus();
		for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageUp', 'PageDown']) {
			expect(prevented(trigger(1), key)).toBe(true);
			trigger(1).focus();
		}
		for (const key of ['ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Tab', 'a']) {
			expect(prevented(trigger(1), key)).toBe(false);
		}
	});

	it('follows the order of the triggers on the page after items are added [ng-acc-28]', async () => {
		const { view, user } = await setup(
			`<div brnAccordion arrowKeyNavigation>
				@if (early) {
					<div brnAccordionItem><h3 brnAccordionHeader><button brnAccordionTrigger>Early</button></h3></div>
				}
				${itemsOf([{}, {}])}
			</div>`,
			{ early: false },
		);
		await view.rerender({ componentProperties: { early: true }, partialUpdate: true });
		await settle(view.fixture);
		const early = screen.getByRole('button', { name: 'Early' });
		trigger(2).focus();
		await user.keyboard('{ArrowDown}');
		expect(early).toHaveFocus();
		await user.keyboard('{ArrowDown}');
		expect(trigger(1)).toHaveFocus();
		await user.keyboard('{Home}');
		expect(early).toHaveFocus();
	});
});
