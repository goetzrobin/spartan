import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelect, BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="open()" (openChangeDetails)="reported($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a">a</div>
			</div>
		</div>
	`,
})
class DecliningHost {
	public readonly select = viewChild.required(BrnSelect);
	public readonly open = signal(false);
	public readonly reports: (readonly [boolean, string])[] = [];

	public reported(details: BrnPopoverChangeDetails): void {
		this.reports.push([details.open, details.reason]);
		if (!details.open) this.open.set(false);
	}
}

describe('SelectRoot.test.tsx › closing', () => {
	it('reports no close after the parent declined an open without canceling it, where Base UI reports one [sel-352]', async () => {
		const fixture = TestBed.createComponent(DecliningHost);
		const host = fixture.componentInstance;
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(host.reports).toEqual([[true, 'trigger-press']]));
		expect(accessible('listbox')).toBeNull();

		host.select().api.close();
		await settle(fixture);
		expect(host.reports).toEqual([[true, 'trigger-press']]);

		host.open.set(true);
		await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
		host.select().api.close();
		await until(fixture, () => expect(host.reports.at(-1)).toEqual([false, 'imperative-action']));
		expect(host.reports).toHaveLength(2);
	});
});
