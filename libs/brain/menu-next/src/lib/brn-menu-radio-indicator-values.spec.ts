import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuRadioGroup [value]="chosen()">
					<div brnMenuRadioItem [value]="1"><span brnMenuRadioItemIndicator data-testid="host-1"></span></div>
					<div brnMenuRadioItem [value]="2"><span brnMenuRadioItemIndicator data-testid="host-2"></span></div>
				</div>
				<div brnMenuRadioGroup defaultValue="b">
					@for (value of values(); track value) {
						<div brnMenuRadioItem [value]="value" [attr.data-testid]="'item-' + value">
							<span
								*brnMenuRadioItemIndicatorPresence
								brnMenuRadioItemIndicator
								[attr.data-testid]="'slot-' + value"
							></span>
							{{ value }}
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class BoundValuesHost {
	public readonly chosen = signal(1);
	public readonly values = signal(['a', 'b']);
}

describe('radio item indicators with bound values', () => {
	it('shows the indicator of the chosen item and follows the group value', async () => {
		const fixture = TestBed.createComponent(BoundValuesHost);
		await settle(fixture);
		expect(get('host-1').hasAttribute('hidden')).toBe(false);
		expect(get('host-2').hasAttribute('hidden')).toBe(true);

		fixture.componentInstance.chosen.set(2);

		await until(fixture, () => expect(get('host-1').hasAttribute('hidden')).toBe(true));
		expect(get('host-2').hasAttribute('hidden')).toBe(false);
		fixture.destroy();
	});

	it('mounts the indicator of an item added to a repeated list once it is chosen', async () => {
		const fixture = TestBed.createComponent(BoundValuesHost);
		await settle(fixture);
		expect(find('slot-a')).toBeNull();
		expect(find('slot-b')).not.toBeNull();

		fixture.componentInstance.values.set(['c', 'a', 'b']);
		await settle(fixture);
		await userEvent.click(get('item-c'));

		await until(fixture, () => expect(find('slot-c')).not.toBeNull());
		await until(fixture, () => expect(find('slot-b')).toBeNull());
		fixture.destroy();
	});
});
