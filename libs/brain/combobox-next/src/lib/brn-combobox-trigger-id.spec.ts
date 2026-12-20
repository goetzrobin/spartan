import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox id="test-id" defaultOpen>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class InsidePopupHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox id="test-id">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
	`,
})
class TriggerBeforeInputHost {}

describe('BrnComboboxTrigger id', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('sets the id on the trigger when the input is inside the popup [cbx-409]', async () => {
		fixture = TestBed.createComponent(InsidePopupHost);
		await settle(fixture);
		expect(get('trigger').getAttribute('id')).toBe('test-id');
		expect(input().getAttribute('id')).not.toBe('test-id');
	});

	it('gives the root id back to an input beside the trigger that registers after it', async () => {
		fixture = TestBed.createComponent(TriggerBeforeInputHost);
		await settle(fixture);
		expect(input().getAttribute('id')).toBe('test-id');
		expect(get('trigger').getAttribute('id')).toBe('test-id-trigger');
	});
});
