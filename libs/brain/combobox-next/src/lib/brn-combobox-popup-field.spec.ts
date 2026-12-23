import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" [validate]="validate">
			<span brnFieldLabel data-testid="label" [nativeLabel]="false">Search</span>
			<div brnCombobox>
				<button brnComboboxTrigger id="x-id" data-testid="trigger">Open</button>
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					@if (withInput()) {
						<input brnComboboxInput data-testid="input" />
					}
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside">Outside</button>
	`,
})
class FieldHost {
	public readonly withInput = signal(true);
	public readonly validated: unknown[] = [];
	public readonly validate = (value: unknown): string => {
		this.validated.push(value);
		return 'error';
	};
}

describe('ComboboxRoot.test.tsx › Field with the input inside the popup', () => {
	let fixture: ComponentFixture<FieldHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function field(setup: (host: FieldHost) => void = () => undefined): Promise<FieldHost> {
		fixture = TestBed.createComponent(FieldHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	it('Field.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id [cbx-590]', async () => {
		await field();
		expect(get('trigger').getAttribute('aria-labelledby')).toBe(get('label').id);
		expect(get('trigger').id).toBe('x-id');
	});

	it.each([true, false])('does not mark as touched when focus moves into the popup [cbx-606]', async (withInput) => {
		const host = await field((setup) => setup.withInput.set(withInput));
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('popup').contains(document.activeElement)).toBe(true);
		});
		expect(host.validated).toEqual([]);
		expect(get('trigger').hasAttribute('data-focused')).toBe(true);
		expect(get('trigger').hasAttribute('data-touched')).toBe(false);
		expect(get('trigger').hasAttribute('aria-invalid')).toBe(false);
	});

	it.each([true, false])('validates when the popup is blurred [cbx-607]', async (withInput) => {
		const host = await field((setup) => setup.withInput.set(withInput));
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('popup').contains(document.activeElement)).toBe(true);
		});
		expect(host.validated).toEqual([]);
		await userEvent.tab();
		expect(document.activeElement).toBe(get('outside'));
		await until(fixture, () => {
			expect(host.validated).toHaveLength(1);
			expect(get('trigger').hasAttribute('data-touched')).toBe(true);
		});
		expect(get('trigger').hasAttribute('data-focused')).toBe(false);
		expect(get('trigger').getAttribute('aria-invalid')).toBe('true');
	});
});
