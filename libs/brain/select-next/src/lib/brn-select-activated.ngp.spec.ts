import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [(value)]="value">
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value placeholder="Select an option" />
			</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem data-testid="clear-option" (click)="clears.push('clear')">Clear</div>
				@for (name of options; track name) {
					<div brnSelectItem [value]="name" [attr.data-testid]="'option-' + name" (click)="activated.push(name)">
						{{ name }}
					</div>
				}
			</div>
		</div>
	`,
})
class ActivatedHost {
	public readonly options = ['Apple', 'Banana', 'Cherry'];
	public readonly value = signal<unknown>(null);
	public readonly activated: string[] = [];
	public readonly clears: string[] = [];
}

type Fixture = ComponentFixture<ActivatedHost>;

async function render(value: unknown = null): Promise<Fixture> {
	const fixture = TestBed.createComponent(ActivatedHost);
	fixture.componentInstance.value.set(value);
	await settle(fixture);
	return fixture;
}

async function opened(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(accessible('listbox')).not.toBe(null);
	});
	await settle(fixture);
}

async function closed(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);
	});
}

async function openWithClick(fixture: Fixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await opened(fixture);
}

async function openWithArrow(fixture: Fixture): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await opened(fixture);
}

async function pickApple(fixture: Fixture): Promise<void> {
	await openWithClick(fixture);
	await userEvent.click(get('option-Apple'));
	await closed(fixture);
}

function lit(): string | null {
	return document.querySelector('[role="option"][data-highlighted]')?.getAttribute('data-testid') ?? null;
}

describe('ng-primitives select › Activated output, as the click of the item', () => {
	it('should emit activated when option with value is clicked [ngsel-90]', async () => {
		const fixture = await render();
		await openWithClick(fixture);

		await userEvent.click(get('option-Apple'));
		await closed(fixture);

		expect(fixture.componentInstance.activated).toEqual(['Apple']);
		expect(fixture.componentInstance.value()).toBe('Apple');
	});

	it('should emit activated when option without value is clicked [ngsel-91]', async () => {
		const fixture = await render('Banana');
		await openWithClick(fixture);

		await userEvent.click(get('clear-option'));
		await closed(fixture);

		expect(fixture.componentInstance.clears).toEqual(['clear']);
		expect(fixture.componentInstance.value()).toBe(null);
	});

	it('should emit activated when Enter is pressed on option with value [ngsel-92]', async () => {
		const fixture = await render();
		await openWithArrow(fixture);
		await userEvent.keyboard('{Home}{ArrowDown}');
		await until(fixture, () => {
			expect(lit()).toBe('option-Apple');
		});

		await userEvent.keyboard('{Enter}');
		await closed(fixture);

		expect(fixture.componentInstance.activated).toEqual(['Apple']);
		expect(fixture.componentInstance.clears).toEqual([]);
		expect(fixture.componentInstance.value()).toBe('Apple');
	});

	it('should emit activated when Enter is pressed on option without value [ngsel-93]', async () => {
		const fixture = await render('Cherry');
		await openWithArrow(fixture);
		await userEvent.keyboard('{Home}');
		await until(fixture, () => {
			expect(lit()).toBe('clear-option');
		});

		await userEvent.keyboard('{Enter}');
		await closed(fixture);

		expect(fixture.componentInstance.clears).toEqual(['clear']);
		expect(fixture.componentInstance.activated).toEqual([]);
		expect(fixture.componentInstance.value()).toBe(null);
	});

	it('should emit activated for each click on the same option [ngsel-94]', async () => {
		const fixture = await render();

		await pickApple(fixture);
		await pickApple(fixture);
		await pickApple(fixture);

		expect(fixture.componentInstance.activated).toEqual(['Apple', 'Apple', 'Apple']);
		expect(fixture.componentInstance.value()).toBe('Apple');
	});
});
