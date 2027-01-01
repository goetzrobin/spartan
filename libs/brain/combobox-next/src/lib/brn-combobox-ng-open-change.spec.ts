import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="outside">Outside</div>
		<div
			brnCombobox
			[multiple]="multiple()"
			[value]="value()"
			(valueChange)="value.set($event)"
			(openChange)="opens.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="combobox-button">▼</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OpenChangeHost {
	public readonly options = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];
	public readonly multiple = signal(false);
	public readonly value = signal<unknown>(null);
	public readonly opens: boolean[] = [];
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts › openChange events', () => {
	let fixture: ComponentFixture<OpenChangeHost>;
	let destroyed = false;

	afterEach(() => {
		if (!destroyed) fixture.destroy();
		destroyed = false;
	});

	async function mount(multiple = false): Promise<OpenChangeHost> {
		fixture = TestBed.createComponent(OpenChangeHost);
		fixture.componentInstance.multiple.set(multiple);
		fixture.componentInstance.value.set(multiple ? [] : null);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function openByButton(host: OpenChangeHost): Promise<void> {
		await userEvent.click(get('combobox-button'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		expect(host.opens).toEqual([true]);
	}

	async function pressOutside(): Promise<void> {
		await userEvent.click(get('outside'));
	}

	it('should emit when clicking outside [ngcbx-177]', async () => {
		const host = await mount();
		await openByButton(host);
		await pressOutside();
		await until(fixture, () => expect(host.opens).toEqual([true, false]));
	});

	it('should emit when pressing Escape key [ngcbx-178]', async () => {
		const host = await mount();
		await openByButton(host);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(host.opens).toEqual([true, false]));
	});

	it('should emit on outside click after selecting an option in multi-select [ngcbx-179]', async () => {
		const host = await mount(true);
		await openByButton(host);
		await userEvent.click(get('Apple'));
		await until(fixture, () => expect(host.value()).toEqual(['Apple']));
		expect(host.opens).toEqual([true]);
		await pressOutside();
		await until(fixture, () => expect(host.opens).toEqual([true, false]));
	});

	it('should emit on Escape key after selecting an option in multi-select [ngcbx-180]', async () => {
		const host = await mount(true);
		await openByButton(host);
		await userEvent.click(get('Apple'));
		await until(fixture, () => expect(host.value()).toEqual(['Apple']));
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(host.opens).toEqual([true, false]));
	});

	it('emits nothing when destroyed while open, unlike ng-primitives [ngcbx-181]', async () => {
		const host = await mount();
		await openByButton(host);
		fixture.destroy();
		destroyed = true;
		expect(host.opens).toEqual([true]);
	});

	it('should not emit when destroyed when already closed [ngcbx-182]', async () => {
		const host = await mount();
		await openByButton(host);
		await pressOutside();
		await until(fixture, () => expect(host.opens).toEqual([true, false]));
		fixture.destroy();
		destroyed = true;
		expect(host.opens).toEqual([true, false]);
	});
});
