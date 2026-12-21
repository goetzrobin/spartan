import { ChangeDetectionStrategy, Component } from '@angular/core';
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
		<div brnField disabled>
			<div brnCombobox>
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class FieldDisabledHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<textarea brnComboboxInput data-testid="input"></textarea>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="apple">apple</div>
					<div brnComboboxItem value="banana">banana</div>
				</div>
			</div>
		</div>
	`,
})
class TextareaHost {}

function textarea(): HTMLTextAreaElement {
	const element = get('input');
	if (!(element instanceof HTMLTextAreaElement)) throw new Error('data-testid="input" is not a textarea');
	return element;
}

describe('BrnComboboxInput element', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('should inherit disabled state from Field.Root [cbx-96]', async () => {
		fixture = TestBed.createComponent(FieldDisabledHost);
		await settle(fixture);
		expect(get('input').hasAttribute('disabled')).toBe(true);
	});

	it('renders as a <textarea> without an invalid `type` attribute and stays editable [cbx-99]', async () => {
		fixture = TestBed.createComponent(TextareaHost);
		await settle(fixture);
		expect(textarea().tagName).toBe('TEXTAREA');
		expect(textarea().hasAttribute('type')).toBe(false);
		await userEvent.type(textarea(), 'app');
		await until(fixture, () => {
			expect(textarea().value).toBe('app');
		});
	});

	it('applies combobox aria attributes to a <textarea> only while the popup is open [cbx-100]', async () => {
		fixture = TestBed.createComponent(TextareaHost);
		await settle(fixture);
		expect(textarea().getAttribute('role')).not.toBe('combobox');
		expect(textarea().hasAttribute('aria-expanded')).toBe(false);
		expect(textarea().hasAttribute('aria-controls')).toBe(false);
		await userEvent.type(textarea(), 'a');
		await until(fixture, () => {
			expect(get('list').getAttribute('role')).toBe('listbox');
		});
		expect(textarea().getAttribute('role')).toBe('combobox');
		expect(textarea().getAttribute('aria-expanded')).toBe('true');
		expect(textarea().getAttribute('aria-controls')).toBe(get('list').id);
	});
});
