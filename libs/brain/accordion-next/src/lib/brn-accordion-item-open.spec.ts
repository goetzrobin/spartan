import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnAccordion, BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

@Component({
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [collapsible]="collapsible()" [(value)]="value">
			<div brnAccordionItem value="one" data-testid="item">
				<h3><button brnAccordionTrigger>One</button></h3>
				<div brnAccordionContent data-testid="content">One</div>
			</div>
			<div brnAccordionItem value="two" data-testid="sibling">
				<h3><button brnAccordionTrigger>Two</button></h3>
				<div brnAccordionContent>Two</div>
			</div>
		</div>
	`,
})
class TwoWayHost {
	public readonly value = signal<readonly unknown[]>([]);
	public readonly collapsible = signal(true);
	public readonly accordion = viewChild.required(BrnAccordion);
}

async function setup(value: readonly unknown[], collapsible: boolean) {
	const view = await render(TwoWayHost);
	const host = view.fixture.componentInstance;
	host.value.set(value);
	host.collapsible.set(collapsible);
	await settle(view.fixture);
	const trigger = screen.getByRole('button', { name: 'One' });
	const press = async (button: HTMLElement = trigger) => {
		fireEvent.click(button);
		await settle(view.fixture);
	};
	return { view, host, trigger, press };
}

describe('BrnAccordion [(value)] and an item', () => {
	it('sets the bound value to the item value when the user opens the item', async () => {
		const { host, trigger, press } = await setup([], true);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await press();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(host.value()).toEqual(['one']);
		await press();
		expect(host.value()).toEqual([]);
	});

	it('opens the item when the bound value comes to hold its value', async () => {
		const { view, host, trigger } = await setup([], true);
		expect(screen.getByTestId('content')).not.toBeVisible();
		host.value.set(['one']);
		await settle(view.fixture);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByTestId('item')).toHaveAttribute('data-open', '');
		expect(screen.getByTestId('item')).not.toHaveAttribute('data-closed');
		expect(screen.getByTestId('content')).toBeVisible();
	});

	it('holds only the pressed item when a press on a sibling closes the open item', async () => {
		const { host, trigger, press } = await setup(['one'], true);
		await press(screen.getByRole('button', { name: 'Two' }));
		expect(host.value()).toEqual(['two']);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByTestId('sibling')).toHaveAttribute('data-open', '');
		expect(screen.getByTestId('sibling')).not.toHaveAttribute('data-closed');
	});

	it('keeps a locked item open, and the bound value, on a trigger click', async () => {
		const { view, host, trigger, press } = await setup(['one'], false);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await press();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(host.value()).toEqual(['one']);
		host.collapsible.set(true);
		await settle(view.fixture);
		await press();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(host.value()).toEqual([]);
	});
});

describe('BrnAccordion value on the last open item of an accordion that may not collapse', () => {
	it('closes the item and empties the value when the bound value becomes empty', async () => {
		const { view, host, trigger } = await setup(['one'], false);
		expect(host.accordion().openValue()).toEqual(['one']);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		host.value.set([]);
		await settle(view.fixture);
		expect(host.accordion().openValue()).toEqual([]);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByTestId('item')).toHaveAttribute('data-closed', '');
		expect(screen.getByTestId('item')).not.toHaveAttribute('data-open');
		expect(document.querySelectorAll('[brnaccordionitem][data-open]')).toHaveLength(0);
	});
});
