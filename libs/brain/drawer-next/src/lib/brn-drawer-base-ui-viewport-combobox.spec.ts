import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnComboboxImports } from '@spartan-ng/brain/combobox-next';
import { userEvent } from '@testing-library/user-event';
import { BrnDrawerImports, type BrnDrawerChangeDetails } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports, BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" (openChangeDetails)="changes.push($event)">
			<div brnDrawerViewport *brnDrawerPortal style="position: fixed; inset: 0">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 300px; height: 200px">
					<div brnDrawerContent>
						<div brnCombobox [defaultOpen]="true">
							<input brnComboboxInput />
							<div brnComboboxPopup *brnComboboxPortal>
								<div brnComboboxList data-testid="listbox" style="max-height: 40px; overflow: auto">
									@for (fruit of fruits; track fruit) {
										<div brnComboboxItem [value]="fruit">{{ fruit }}</div>
									}
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ComboboxHost {
	public readonly changes: BrnDrawerChangeDetails[] = [];
	public readonly fruits = [
		'Apple',
		'Banana',
		'Cherry',
		'Date',
		'Elderberry',
		'Fig',
		'Grape',
		'Honeydew',
		'Kiwi',
		'Lime',
	];
}

const restores: (() => void)[] = [];

afterEach(() => {
	for (const restore of restores.splice(0)) restore();
});

describe('BrnDrawerViewport with a portaled combobox, from Base UI DrawerViewport.test.tsx', () => {
	it('allows touch gestures on a portaled combobox popup without starting drawer swipe [drw-125]', async () => {
		const fixture = TestBed.createComponent(ComboboxHost);
		await settle(fixture);
		const listbox = need('listbox');
		const backdrop = need('backdrop');
		expect(need('popup').contains(listbox)).toBe(false);
		expect(listbox.scrollHeight).toBeGreaterThan(listbox.clientHeight);
		restores.push(pointHitsAt(() => listbox));

		const rect = listbox.getBoundingClientRect();
		const clientX = rect.left + rect.width / 2;
		const user = userEvent.setup();
		await user.pointer([
			{ target: listbox, coords: { clientX, clientY: rect.top + rect.height - 8 }, keys: '[TouchA>]' },
			{ target: listbox, coords: { clientX, clientY: rect.top + rect.height / 2 }, pointerName: 'TouchA' },
			{ target: listbox, coords: { clientX, clientY: rect.top + 8 }, pointerName: 'TouchA' },
			{ keys: '[/TouchA]' },
		]);
		await settle(fixture);

		expect(backdrop).not.toHaveAttribute('data-swiping');
		expect(fixture.componentInstance.changes).toEqual([]);
		expect(listbox).toBeVisible();

		fireTouch(listbox, 'touchstart', [{ clientX, clientY: rect.top + rect.height - 8 }]);
		fireTouch(listbox, 'touchmove', [{ clientX, clientY: rect.top + rect.height / 2 }]);
		const scrolls = fireTouch(listbox, 'touchmove', [{ clientX, clientY: rect.top + 8 }]);
		await settle(fixture);
		expect(scrolls).toBe(true);
		expect(backdrop).not.toHaveAttribute('data-swiping');

		fireTouch(listbox, 'touchend', [{ clientX, clientY: rect.top + 8 }]);
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([]);
		expect(listbox).toBeVisible();
	});
});
