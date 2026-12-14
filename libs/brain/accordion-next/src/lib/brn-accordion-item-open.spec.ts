import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnAccordion, BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

@Component({
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [collapsible]="collapsible()">
			<div brnAccordionItem value="one" [(open)]="open" data-testid="item">
				<h3><button brnAccordionTrigger>One</button></h3>
				<div brnAccordionContent data-testid="content">One</div>
			</div>
			<div brnAccordionItem>
				<h3><button brnAccordionTrigger>Two</button></h3>
				<div brnAccordionContent>Two</div>
			</div>
		</div>
	`,
})
class TwoWayHost {
	public readonly open = signal(false);
	public readonly collapsible = signal(true);
	public readonly accordion = viewChild.required(BrnAccordion);
}

async function setup(open: boolean, collapsible: boolean) {
	const view = await render(TwoWayHost);
	const host = view.fixture.componentInstance;
	host.open.set(open);
	host.collapsible.set(collapsible);
	await settle(view.fixture);
	const trigger = screen.getByRole('button', { name: 'One' });
	const press = async () => {
		fireEvent.click(trigger);
		await settle(view.fixture);
	};
	return { view, host, trigger, press };
}

describe('BrnAccordionItem [(open)]', () => {
	it('sets the bound signal to true when the user opens the item', async () => {
		const { host, trigger, press } = await setup(false, true);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await press();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(host.open()).toBe(true);
		await press();
		expect(host.open()).toBe(false);
	});

	it('opens the item when the bound signal is set to true', async () => {
		const { view, host, trigger } = await setup(false, true);
		expect(screen.getByTestId('content')).not.toBeVisible();
		host.open.set(true);
		await settle(view.fixture);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByTestId('item')).toHaveAttribute('data-state', 'open');
		expect(screen.getByTestId('content')).toBeVisible();
	});

	it('keeps a locked item open, and the bound signal true, on a trigger click', async () => {
		const { view, host, trigger, press } = await setup(true, false);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await press();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(host.open()).toBe(true);
		host.collapsible.set(true);
		await settle(view.fixture);
		await press();
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(host.open()).toBe(false);
	});
});

describe('BrnAccordionItem open input on the last open item of an accordion that may not collapse', () => {
	it('closes the item and empties the value when the bound value becomes false', async () => {
		const { view, host, trigger } = await setup(true, false);
		expect(host.accordion().openValue()).toEqual(['one']);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		host.open.set(false);
		await settle(view.fixture);
		expect(host.accordion().openValue()).toEqual([]);
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByTestId('item')).toHaveAttribute('data-state', 'closed');
		expect(document.querySelectorAll('[brnaccordionitem][data-state="open"]')).toHaveLength(0);
	});
});
