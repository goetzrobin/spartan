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

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<div brnSelect name="fruit" [multiple]="multiple()" [value]="bound()" (valueChange)="changes.push($event)">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					@for (item of ['apple', 'orange']; track item) {
						<div brnSelectItem [value]="item" [attr.data-testid]="item">
							{{ item }}
							<span *brnSelectItemIndicatorPresence [attr.data-testid]="item + '-check'">✓</span>
						</div>
					}
				</div>
			</div>
		</form>
	`,
})
class MarksHost {
	public readonly multiple = signal(false);
	public readonly bound = signal<unknown>('apple');
	public readonly changes: unknown[] = [];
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

	it.each([
		{ kind: 'single', multiple: false, bound: 'apple', picked: 'orange' },
		{ kind: 'multiple', multiple: true, bound: ['apple'], picked: ['apple', 'orange'] },
	])('marks only the one-way value in the list of a $kind select after a pick', async ({ multiple, bound, picked }) => {
		const fixture = TestBed.createComponent(MarksHost);
		const host = fixture.componentInstance;
		host.multiple.set(multiple);
		host.bound.set(bound);
		await settle(fixture);

		const opened = () => until(fixture, () => expect(find('orange')?.checkVisibility()).toBe(true));
		await userEvent.click(get('trigger'));
		await opened();
		await userEvent.click(get('orange'));
		await until(fixture, () => expect(host.changes).toEqual([picked]));
		if (!multiple) {
			await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
			await userEvent.click(get('trigger'));
			await opened();
		}
		await settle(fixture);

		expect(get('apple').getAttribute('aria-selected')).toBe('true');
		expect(get('orange').getAttribute('aria-selected')).toBe('false');
		expect(find('apple-check')).not.toBe(null);
		expect(find('orange-check')).toBe(null);
		expect(new FormData(document.querySelector('form') ?? undefined).getAll('fruit')).toEqual(['apple']);
	});
});
