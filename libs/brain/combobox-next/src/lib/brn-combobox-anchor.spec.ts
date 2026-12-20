import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="true">
			<input brnComboboxInput data-testid="input" style="width: 120px" />
			<button brnComboboxTrigger data-testid="trigger" style="width: 240px">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="One">One</div>
				</div>
			</div>
		</div>
	`,
})
class AnchorHost {}

describe('BrnCombobox default anchor', () => {
	let fixture: ComponentFixture<AnchorHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('uses the input when input group is absent [cbx-269]', async () => {
		fixture = TestBed.createComponent(AnchorHost);
		await settle(fixture);
		const width = input().getBoundingClientRect().width;
		await until(fixture, () => {
			const anchor = get('popup').parentElement?.style.getPropertyValue('--anchor-width') ?? '';
			expect(Number.parseFloat(anchor)).toBeCloseTo(width, 0);
		});
		const anchor = get('popup').parentElement?.style.getPropertyValue('--anchor-width') ?? '';
		expect(Number.parseFloat(anchor)).not.toBeCloseTo(get('trigger').getBoundingClientRect().width, 0);
	});
});
