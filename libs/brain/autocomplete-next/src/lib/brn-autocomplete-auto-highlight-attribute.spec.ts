import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { input, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete autoHighlight>
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="alpha">alpha</div>
					<div brnAutocompleteItem value="alpine">alpine</div>
				</div>
			</div>
		</div>
	`,
})
class BareAttributeHost {}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete autoHighlight="false">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="alpha">alpha</div>
					<div brnAutocompleteItem value="alpine">alpine</div>
				</div>
			</div>
		</div>
	`,
})
class FalseAttributeHost {}

describe('BrnAutocomplete autoHighlight as a static attribute', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('switches auto-highlight on with the bare attribute', async () => {
		fixture = TestBed.createComponent(BareAttributeHost);
		await settle(fixture);
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(option('alpha').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('keeps auto-highlight off with autoHighlight="false"', async () => {
		fixture = TestBed.createComponent(FalseAttributeHost);
		await settle(fixture);
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(option('alpha').isConnected).toBe(true);
		});
		await settle(fixture);
		expect(option('alpha').hasAttribute('data-highlighted')).toBe(false);
	});
});
