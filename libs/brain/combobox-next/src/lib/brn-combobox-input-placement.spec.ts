import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen defaultValue="apple">
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class DefaultOpenInsidePopupHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [value]="value()" (inputValueChange)="inputValues.push($event)">
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					<div brnComboboxItem value="Apple">Apple</div>
					<div brnComboboxItem value="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class ClosedInsidePopupHost {
	public readonly value = signal<string | null>(null);
	public readonly inputValues: string[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="Apple">Apple</div>
				</div>
			</div>
		</div>
	`,
})
class BesideTriggerHost {}

describe('BrnCombobox input placement', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('does not set input value for input-inside-popup pattern [cbx-436]', async () => {
		fixture = TestBed.createComponent(DefaultOpenInsidePopupHost);
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		await settle(fixture);
		expect(input().value).toBe('');
	});

	it('treats the input as inside the popup before the popup has mounted it', async () => {
		fixture = TestBed.createComponent(ClosedInsidePopupHost);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		const trigger = get('trigger');
		expect(trigger.getAttribute('role')).toBe('combobox');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
		expect(trigger.getAttribute('tabindex')).toBe('0');
	});

	it('does not mirror a value written while the popup input is unmounted', async () => {
		const host = TestBed.createComponent(ClosedInsidePopupHost);
		fixture = host;
		await settle(host);
		host.componentInstance.value.set('Banana');
		await settle(host);
		expect(host.componentInstance.inputValues).toEqual([]);
	});

	it('leaves the trigger a plain button once an input registers beside it', async () => {
		fixture = TestBed.createComponent(BesideTriggerHost);
		await settle(fixture);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('role')).toBe(false);
		expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
		expect(trigger.getAttribute('tabindex')).toBe('-1');
		expect(input().getAttribute('role')).toBe('combobox');
	});
});
