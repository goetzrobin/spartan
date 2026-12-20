import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="visible-input" />
		</div>
	`,
})
class ExternalInputHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			@if (showInput()) {
				<input brnComboboxInput data-testid="visible-input" />
			} @else {
				<button brnComboboxTrigger data-testid="trigger">Open</button>
			}
		</div>
	`,
})
class TriggerHost {
	public readonly showInput = signal(false);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="popup-input" />
			</div>
		</div>
	`,
})
class InsidePopupHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox></div>
	`,
})
class BareHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[name]="name()"
			[multiple]="multiple()"
			[defaultOpen]="defaultOpen()"
			[itemToStringValue]="toValue"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="visible-input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="apple">Apple</div>
					<div brnComboboxItem [value]="{ code: 'US', label: 'United States' }">United States</div>
				</div>
			</div>
		</div>
	`,
})
class AutofillHost {
	public readonly name = signal<string | undefined>(undefined);
	public readonly multiple = signal(false);
	public readonly defaultOpen = signal(false);
	public readonly values: unknown[] = [];
	public readonly toValue = (item: unknown) =>
		typeof item === 'object' && item !== null && 'code' in item ? String(item.code) : String(item);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox name="test" keepMounted (inputValueChange)="inputValues.push($event)">
			<input brnComboboxInput data-testid="visible-input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a" data-testid="a">a</div>
					<div brnComboboxItem value="b" data-testid="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class KeptMountedHost {
	public readonly inputValues: string[] = [];
}

function hiddenControl(): HTMLInputElement {
	const control = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
	if (control === null) throw new Error('no hidden control');
	return control;
}

function autofill(value: string): void {
	const control = hiddenControl();
	control.value = value;
	control.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('BrnCombobox hidden control', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function create<T>(type: new () => T, setup: (host: T) => void = () => undefined): Promise<T> {
		const host = TestBed.createComponent(type);
		fixture = host;
		setup(host.componentInstance);
		await settle(host);
		return host.componentInstance;
	}

	it('moves focus from the hidden control to an external input [cbx-642]', async () => {
		await create(ExternalInputHost);
		hiddenControl().dispatchEvent(new FocusEvent('focus'));
		expect(document.activeElement).toBe(input('visible-input'));
	});

	it('falls back to the trigger when the hidden control is focused [cbx-643]', async () => {
		await create(TriggerHost);
		hiddenControl().dispatchEvent(new FocusEvent('focus'));
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('falls back to the trigger after an external input unmounts [cbx-644]', async () => {
		const host = await create(TriggerHost, (setup) => setup.showInput.set(true));
		host.showInput.set(false);
		await settle(fixture);
		hiddenControl().dispatchEvent(new FocusEvent('focus'));
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('moves hidden-control focus to the trigger when the input is inside the popup [cbx-645]', async () => {
		await create(InsidePopupHost);
		hiddenControl().dispatchEvent(new FocusEvent('focus'));
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('safely handles hidden-control focus without a visible control [cbx-646]', async () => {
		await create(BareHost);
		hiddenControl().dispatchEvent(new FocusEvent('focus'));
		expect(document.activeElement).toBe(document.body);
	});

	it('ignores scalar browser autofill in multiple mode [cbx-647]', async () => {
		const host = await create(AutofillHost, (setup) => {
			setup.multiple.set(true);
			setup.defaultOpen.set(true);
		});
		autofill('apple');
		await settle(fixture);
		expect(host.values).toEqual([]);
	});

	it('ignores unmatched browser autofill in single mode [cbx-648]', async () => {
		const host = await create(AutofillHost, (setup) => {
			setup.name.set('fruit');
			setup.defaultOpen.set(true);
		});
		autofill('orange');
		await settle(fixture);
		expect(host.values).toEqual([]);
	});

	it('selects a registered item whose rendered label matches the autofill regardless of case', async () => {
		const host = await create(AutofillHost, (setup) => {
			setup.name.set('fruit');
			setup.defaultOpen.set(true);
		});
		autofill('APPLE');
		await settle(fixture);
		expect(host.values).toEqual(['apple']);
		expect(input('visible-input').value).toBe('apple');
	});

	it('selects a registered item by its serialized value', async () => {
		const host = await create(AutofillHost, (setup) => {
			setup.name.set('country');
			setup.defaultOpen.set(true);
		});
		autofill('us');
		await settle(fixture);
		expect(host.values).toEqual([{ code: 'US', label: 'United States' }]);
	});

	it('should handle browser autofill [cbx-389]', async () => {
		const host = await create(KeptMountedHost);
		autofill('b');
		await settle(fixture);
		expect(host.inputValues.at(-1)).toBe('b');
		await userEvent.click(input('visible-input'));
		await until(fixture, () => {
			expect(get('b').getAttribute('aria-selected')).toBe('true');
		});
	});
});
