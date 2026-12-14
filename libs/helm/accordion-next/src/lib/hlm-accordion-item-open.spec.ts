import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmAccordionImports } from '../index';

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-accordion>
			<hlm-accordion-item [(open)]="first">
				<hlm-accordion-trigger>One</hlm-accordion-trigger>
				<hlm-accordion-content>First</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item [(open)]="second">
				<hlm-accordion-trigger>Two</hlm-accordion-trigger>
				<hlm-accordion-content>Second</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
	`,
})
class OpenHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

function items(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[data-slot="accordion-item"]'));
}

function trigger(index: number): HTMLButtonElement {
	const found = items()[index]?.querySelector<HTMLButtonElement>('button');
	if (!found) throw new Error(`No trigger at index ${index}.`);
	return found;
}

describe('HlmAccordionItem [(open)]', () => {
	let fixture: ComponentFixture<OpenHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OpenHost);
		await settle(fixture);
	});

	afterEach(() => fixture.destroy());

	it('opens the item whose bound signal becomes true', async () => {
		expect(items().map((item) => item.getAttribute('data-state'))).toEqual(['closed', 'closed']);
		fixture.componentInstance.second.set(true);
		await settle(fixture);
		expect(items().map((item) => item.getAttribute('data-state'))).toEqual(['closed', 'open']);
		expect(trigger(1).getAttribute('aria-expanded')).toBe('true');
	});

	it('sets the bound signal to true after a click on the trigger of a closed item', async () => {
		trigger(0).click();
		await settle(fixture);
		expect(items().map((item) => item.getAttribute('data-state'))).toEqual(['open', 'closed']);
		expect(fixture.componentInstance.first()).toBe(true);
	});
});

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-accordion>
			<hlm-accordion-item>
				<hlm-accordion-trigger>One</hlm-accordion-trigger>
				<hlm-accordion-content>First</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item open>
				<hlm-accordion-trigger>Two</hlm-accordion-trigger>
				<hlm-accordion-content>Second</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
	`,
})
class StaticOpenHost {}

describe('HlmAccordionItem open', () => {
	it('opens an item with a static open attribute on the first render', async () => {
		const fixture = TestBed.createComponent(StaticOpenHost);
		await settle(fixture);
		expect(items().map((item) => item.getAttribute('data-state'))).toEqual(['closed', 'open']);
		expect(trigger(1).getAttribute('aria-expanded')).toBe('true');
		fixture.destroy();
	});
});
