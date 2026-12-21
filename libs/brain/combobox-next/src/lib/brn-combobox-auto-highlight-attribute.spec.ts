import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox autoHighlight>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="apple" data-testid="apple">apple</div>
					<div brnComboboxItem value="apricot" data-testid="apricot">apricot</div>
				</div>
			</div>
		</div>
	`,
})
class BareAttributeHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox autoHighlight="false">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="apple" data-testid="apple">apple</div>
				</div>
			</div>
		</div>
	`,
})
class FalseAttributeHost {}

describe('BrnCombobox autoHighlight as an attribute', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('turns auto-highlight on with the bare attribute', async () => {
		fixture = TestBed.createComponent(BareAttributeHost);
		await settle(fixture);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('leaves auto-highlight off with autoHighlight="false"', async () => {
		fixture = TestBed.createComponent(FalseAttributeHost);
		await settle(fixture);
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(get('apple').isConnected).toBe(true);
		});
		await settle(fixture);
		expect(get('apple').hasAttribute('data-highlighted')).toBe(false);
	});
});
