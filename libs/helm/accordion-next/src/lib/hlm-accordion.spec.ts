import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnAccordionChangeDetails, BrnAccordionItemChangeDetails } from '@spartan-ng/brain/accordion-next';
import { HlmAccordionImports } from '../index';

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-accordion
			[type]="type()"
			[disabled]="disabled()"
			[collapsible]="collapsible()"
			[arrowKeyNavigation]="arrowKeyNavigation()"
			orientation="horizontal"
			[(value)]="value"
			(valueChangeDetails)="details.push($event)"
		>
			<hlm-accordion-item value="one" (openChange)="opened.push($event)" (openChangeDetails)="asked.push($event)">
				<hlm-accordion-trigger triggerId="first-trigger" triggerClass="custom-trigger">One</hlm-accordion-trigger>
				<hlm-accordion-content id="first-panel">First</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item value="two" [disabled]="itemDisabled()">
				<hlm-accordion-trigger>Two</hlm-accordion-trigger>
				<hlm-accordion-content *hlmAccordionPresence>Second</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item value="three">
				<hlm-accordion-trigger [disabled]="triggerDisabled()">Three</hlm-accordion-trigger>
				<hlm-accordion-content hiddenUntilFound>
					<ng-template hlmAccordionContentLazy><span id="lazy">Third</span></ng-template>
				</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
	`,
})
class Host {
	public readonly type = signal<'single' | 'multiple'>('single');
	public readonly disabled = signal(false);
	public readonly collapsible = signal(true);
	public readonly arrowKeyNavigation = signal(false);
	public readonly itemDisabled = signal(false);
	public readonly triggerDisabled = signal(false);
	public readonly value = signal<readonly unknown[]>([]);
	public readonly details: BrnAccordionChangeDetails[] = [];
	public readonly opened: boolean[] = [];
	public readonly asked: BrnAccordionItemChangeDetails[] = [];
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

function all<Element extends HTMLElement = HTMLElement>(
	fixture: ComponentFixture<unknown>,
	selector: string,
): Element[] {
	return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<Element>(selector));
}

function three<Element>(list: readonly Element[]): [Element, Element, Element] {
	const [first, second, third] = list;
	if (first === undefined || second === undefined || third === undefined) throw new Error('expected three elements');
	return [first, second, third];
}

function one(fixture: ComponentFixture<unknown>, selector: string): HTMLElement {
	const [element] = all(fixture, selector);
	if (element === undefined) throw new Error(`no element matches ${selector}`);
	return element;
}

describe('HlmAccordion (next)', () => {
	const setup = async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		return {
			fixture,
			host: fixture.componentInstance,
			triggers: three(all<HTMLButtonElement>(fixture, 'button[brnAccordionTrigger]')),
		};
	};

	it('names its parts with data-slot, keeps the 1.x classes and puts the trigger in a heading', async () => {
		const { fixture, triggers } = await setup();
		expect(one(fixture, 'hlm-accordion')).toHaveAttribute('data-slot', 'accordion');
		expect(one(fixture, 'hlm-accordion')).toHaveClass('spartan-accordion', 'flex', 'w-full', 'flex-col');
		expect(one(fixture, 'hlm-accordion')).toHaveAttribute('data-orientation', 'horizontal');
		expect(one(fixture, 'hlm-accordion-item')).toHaveAttribute('data-slot', 'accordion-item');
		expect(one(fixture, 'hlm-accordion-item')).toHaveClass('spartan-accordion-item');
		expect(one(fixture, 'hlm-accordion-content')).toHaveAttribute('data-slot', 'accordion-content');
		expect(one(fixture, 'hlm-accordion-content')).toHaveClass('spartan-accordion-content', 'overflow-hidden');
		expect(one(fixture, 'hlm-accordion-content > div')).toHaveClass('spartan-accordion-content-inner');
		expect(triggers[0]).toHaveAttribute('data-slot', 'accordion-trigger');
		expect(triggers[0]).toHaveClass('spartan-accordion-trigger', 'custom-trigger');
		expect(triggers[0].parentElement?.tagName).toBe('H3');
		expect(all(fixture, 'ng-icon[data-slot="accordion-trigger-icon"]')).toHaveLength(6);
	});

	it('passes the trigger id, the content id and hiddenUntilFound to the brain parts', async () => {
		const { fixture, triggers } = await setup();
		const panel = one(fixture, '#first-panel');
		expect(triggers[0]).toHaveAttribute('id', 'first-trigger');
		expect(panel).toHaveAttribute('aria-labelledby', 'first-trigger');
		expect(panel).toHaveAttribute('role', 'region');
		expect(panel).toHaveAttribute('hidden', '');
		expect(all(fixture, 'hlm-accordion-content').at(-1)).toHaveAttribute('hidden', 'until-found');
		triggers[0].click();
		await settle(fixture);
		expect(triggers[0]).toHaveAttribute('aria-controls', 'first-panel');
		expect(panel).not.toHaveAttribute('hidden');
	});

	it('opens one item at a time, binds the value two ways and emits the item and the value changes', async () => {
		const { fixture, host, triggers } = await setup();
		triggers[0].click();
		await settle(fixture);
		expect(host.value()).toEqual(['one']);
		expect(host.opened).toEqual([true]);
		expect(host.asked.map((details) => details.open)).toEqual([true]);
		expect(host.details.map((details) => details.value)).toEqual([['one']]);
		expect(host.details.map((details) => details.reason)).toEqual(['trigger-press']);

		triggers[1].click();
		await settle(fixture);
		expect(host.value()).toEqual(['two']);
		expect(one(fixture, 'hlm-accordion-item')).toHaveAttribute('data-closed', '');
		expect(one(fixture, 'hlm-accordion-item')).not.toHaveAttribute('data-open');
		expect(all(fixture, 'hlm-accordion-content')).toHaveLength(3);

		host.value.set([]);
		await settle(fixture);
		expect(all(fixture, 'hlm-accordion-content')).toHaveLength(2);
		expect(triggers[1]).toHaveAttribute('aria-expanded', 'false');
	});

	it('unmounts a closed content in a presence, and renders lazy content once its item opens', async () => {
		const { fixture, host, triggers } = await setup();
		expect(all(fixture, 'hlm-accordion-content')).toHaveLength(2);
		expect(all(fixture, '#lazy')).toHaveLength(0);
		triggers[2].click();
		await settle(fixture);
		expect(all(fixture, '#lazy')).toHaveLength(1);
		host.value.set([]);
		await settle(fixture);
		expect(all(fixture, '#lazy')).toHaveLength(1);
	});

	it('disables through the accordion, an item or a trigger, and locks the open item when it may not collapse', async () => {
		const { fixture, host, triggers } = await setup();
		host.itemDisabled.set(true);
		host.triggerDisabled.set(true);
		await settle(fixture);
		expect(triggers.map((trigger) => trigger.disabled)).toEqual([false, true, true]);
		const items = three(all(fixture, 'hlm-accordion-item'));
		expect(items[1]).toHaveAttribute('data-disabled');
		expect(items[2]).not.toHaveAttribute('data-disabled');
		expect(triggers[2]).toHaveAttribute('data-disabled');

		host.disabled.set(true);
		await settle(fixture);
		expect(triggers.map((trigger) => trigger.disabled)).toEqual([true, true, true]);
		expect(one(fixture, 'hlm-accordion')).toHaveAttribute('data-disabled');

		host.disabled.set(false);
		host.collapsible.set(false);
		await settle(fixture);
		triggers[0].click();
		await settle(fixture);
		expect(triggers[0]).toHaveAttribute('aria-disabled', 'true');
		triggers[0].click();
		await settle(fixture);
		expect(host.value()).toEqual(['one']);
	});

	it('keeps several items open when multiple', async () => {
		const { fixture, host, triggers } = await setup();
		host.type.set('multiple');
		await settle(fixture);
		triggers[0].click();
		await settle(fixture);
		triggers[1].click();
		await settle(fixture);
		expect(host.value()).toEqual(['one', 'two']);
	});

	it('forwards arrowKeyNavigation: off by default, and the arrow keys move focus once it is set [ng-acc-29]', async () => {
		const { fixture, host, triggers } = await setup();
		const press = (key: string) =>
			document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
		triggers[0].focus();
		expect(press('ArrowRight')).toBe(true);
		expect(document.activeElement).toBe(triggers[0]);

		host.arrowKeyNavigation.set(true);
		await settle(fixture);
		expect(press('ArrowRight')).toBe(false);
		expect(document.activeElement).toBe(triggers[1]);
		expect(press('End')).toBe(false);
		expect(document.activeElement).toBe(triggers[2]);
		expect(press('ArrowRight')).toBe(false);
		expect(document.activeElement).toBe(triggers[0]);
		expect(press('ArrowDown')).toBe(true);
		expect(document.activeElement).toBe(triggers[0]);
		for (const trigger of triggers) expect(trigger).not.toHaveAttribute('tabindex');
		expect(host.value()).toEqual([]);
	});
});
