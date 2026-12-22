import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [value]="'apple'" (valueChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="one-way"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="apple">Apple</div>
				<div brnSelectItem value="orange" data-testid="one-way-orange">Orange</div>
			</div>
		</div>
		<div brnSelect defaultValue="apple">
			<button brnSelectTrigger data-testid="start"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="apple">Apple</div>
				<div brnSelectItem value="orange" data-testid="start-orange">Orange</div>
			</div>
		</div>
		<div brnSelect [value]="value()" (valueChange)="value.set($event)">
			<button brnSelectTrigger data-testid="written-back"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="apple">Apple</div>
				<div brnSelectItem value="orange" data-testid="written-back-orange">Orange</div>
			</div>
		</div>
	`,
})
class ValueHost {
	public readonly value = signal<unknown>('apple');
	public readonly changes: unknown[] = [];
}

async function pickOrange(fixture: ComponentFixture<ValueHost>, id: string): Promise<string> {
	expect(get(id).textContent?.trim()).toBe('apple');
	await userEvent.click(get(id));
	await until(fixture, () => expect(find(`${id}-orange`)?.checkVisibility()).toBe(true));
	await userEvent.click(get(`${id}-orange`));
	await until(fixture, () => expect(get(id).getAttribute('aria-expanded')).toBe('false'));
	await settle(fixture);
	return get(id).textContent?.trim() ?? '';
}

describe('the value of a 1.x select on select-next (select-1x:value)', () => {
	it('keeps a one-way value after a pick, and only emits the pick', async () => {
		const fixture = TestBed.createComponent(ValueHost);
		await settle(fixture);

		expect(await pickOrange(fixture, 'one-way')).toBe('apple');
		expect(fixture.componentInstance.changes).toEqual(['orange']);
	});

	it('takes the pick where the value is only the start value, with defaultValue', async () => {
		const fixture = TestBed.createComponent(ValueHost);
		await settle(fixture);

		expect(await pickOrange(fixture, 'start')).toBe('orange');
	});

	it('takes the pick where the parent writes it back in valueChange', async () => {
		const fixture = TestBed.createComponent(ValueHost);
		await settle(fixture);

		expect(await pickOrange(fixture, 'written-back')).toBe('orange');
		expect(fixture.componentInstance.value()).toBe('orange');
	});
});
