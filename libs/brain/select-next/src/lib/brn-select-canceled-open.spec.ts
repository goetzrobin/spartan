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
class CancelingHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly select = viewChild.required(BrnSelect);
	public readonly cancelsOpen = signal(true);
	public readonly cancels = signal(0);
	public readonly reports: (readonly [boolean, string])[] = [];

	public reported(details: BrnPopoverChangeDetails): void {
		this.reports.push([details.open, details.reason]);
		if (details.open && this.cancelsOpen()) {
			details.cancel();
			this.cancels.set(this.cancels() + 1);
		}
	}
}

describe('SelectRoot.test.tsx › closing', () => {
	it.each([
		{ kind: 'controlled', open: false },
		{ kind: 'uncontrolled', open: undefined },
	])('does not report a close after the parent canceled an open of a $kind select [sel-353]', async ({ open }) => {
		const fixture = TestBed.createComponent(CancelingHost);
		const host = fixture.componentInstance;
		host.open.set(open);
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(host.reports).toEqual([[true, 'trigger-press']]));
		expect(host.cancels()).toBe(1);
		expect(accessible('listbox')).toBeNull();

		host.select().api.close();
		await settle(fixture);
		expect(host.reports).toEqual([[true, 'trigger-press']]);
	});

	it('opens and reports the close when the parent does not cancel', async () => {
		const fixture = TestBed.createComponent(CancelingHost);
		const host = fixture.componentInstance;
		host.cancelsOpen.set(false);
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(accessible('listbox')).not.toBeNull());

		host.select().api.close();
		await until(fixture, () => expect(host.reports.at(-1)).toEqual([false, 'imperative-action']));
	});
});
