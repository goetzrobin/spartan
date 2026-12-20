import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelect, BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<div brnSelect [alignItemWithTrigger]="false" (openChangeDetails)="changed($event)">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Pick" /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="a" data-testid="a"><span brnSelectItemText>a</span></div>
					<div brnSelectItem value="b" data-testid="b"><span brnSelectItemText>b</span></div>
				</div>
			</div>
		</div>
	`,
})
class RefusingHost {
	public readonly select = viewChild.required(BrnSelect);
	public readonly refuses = signal(true);
	public readonly asked: string[] = [];

	public changed(change: BrnPopoverChangeDetails): void {
		this.asked.push(`${change.open} ${change.reason}`);
		if (this.refuses()) change.cancel();
	}
}

function highlighted(): string[] {
	return ['a', 'b'].filter((id) => find(id)?.hasAttribute('data-highlighted') === true);
}

async function shown(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(find('a')).not.toBe(null);
	});
	await settle(fixture, 50);
}

describe('<Select.Trigger /> a press the parent refuses', () => {
	it.each([
		['ArrowUp', 'b'],
		['Enter', 'a'],
	])('highlights nothing when code opens the popup later, after a refused %s', async (key) => {
		const fixture = TestBed.createComponent(RefusingHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard(`{${key}}`);
		await settle(fixture, 50);
		expect(fixture.componentInstance.asked).toEqual(['true trigger-press']);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');

		fixture.componentInstance.refuses.set(false);
		fixture.componentInstance.select().api.open();
		await shown(fixture);

		expect(highlighted()).toEqual([]);
	});

	it.each([
		['ArrowUp', 'b'],
		['Enter', 'a'],
	])('highlights the item the key asks for when the parent allows a %s', async (key, item) => {
		const fixture = TestBed.createComponent(RefusingHost);
		fixture.componentInstance.refuses.set(false);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard(`{${key}}`);
		await shown(fixture);

		expect(highlighted()).toEqual([item]);
	});
});
