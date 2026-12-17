import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmAccordionImports } from '../index';

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-accordion [(value)]="value">
			<hlm-accordion-item value="one">
				<hlm-accordion-trigger>One</hlm-accordion-trigger>
				<hlm-accordion-content>First</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item value="two">
				<hlm-accordion-trigger>Two</hlm-accordion-trigger>
				<hlm-accordion-content>Second</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
	`,
})
class OpenHost {
	public readonly value = signal<readonly unknown[]>([]);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

function openOrClosed(element: HTMLElement): string {
	const open = element.hasAttribute('data-open');
	const closed = element.hasAttribute('data-closed');
	if (open === closed) return `data-open ${open} and data-closed ${closed}`;
	return open ? 'open' : 'closed';
}

function items(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[data-slot="accordion-item"]'));
}

function trigger(index: number): HTMLButtonElement {
	const found = items()[index]?.querySelector<HTMLButtonElement>('button');
	if (!found) throw new Error(`No trigger at index ${index}.`);
	return found;
}

describe('HlmAccordion [(value)] and its items', () => {
	let fixture: ComponentFixture<OpenHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OpenHost);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('opens the item whose value the bound signal comes to hold', async () => {
		expect(items().map((item) => openOrClosed(item))).toEqual(['closed', 'closed']);
		fixture.componentInstance.value.set(['two']);
		await settle(fixture);
		expect(items().map((item) => openOrClosed(item))).toEqual(['closed', 'open']);
		expect(trigger(1).getAttribute('aria-expanded')).toBe('true');
	});

	it('sets the bound signal to the item value after a click on the trigger of a closed item', async () => {
		trigger(0).click();
		await settle(fixture);
		expect(items().map((item) => openOrClosed(item))).toEqual(['open', 'closed']);
		expect(fixture.componentInstance.value()).toEqual(['one']);
	});

	it('holds only the pressed item after a press on a sibling of the open item', async () => {
		trigger(0).click();
		await settle(fixture);
		trigger(1).click();
		await settle(fixture);
		expect(items().map((item) => openOrClosed(item))).toEqual(['closed', 'open']);
		expect(fixture.componentInstance.value()).toEqual(['two']);
	});
});

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-accordion [defaultValue]="['two']">
			<hlm-accordion-item>
				<hlm-accordion-trigger>One</hlm-accordion-trigger>
				<hlm-accordion-content>First</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item value="two">
				<hlm-accordion-trigger>Two</hlm-accordion-trigger>
				<hlm-accordion-content>Second</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
	`,
})
class StaticOpenHost {}

describe('HlmAccordion defaultValue', () => {
	it('opens the item named by defaultValue on the first render', async () => {
		const fixture = TestBed.createComponent(StaticOpenHost);
		await settle(fixture);
		expect(items().map((item) => openOrClosed(item))).toEqual(['closed', 'open']);
		expect(trigger(1).getAttribute('aria-expanded')).toBe('true');
		fixture.destroy();
	});
});
