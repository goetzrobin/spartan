import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select align reopen spec: the popup has no positioner.');
	return element;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<div brnSelect keepMounted defaultValue="a" (openChangeDetails)="changes.push($event)">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="a" data-testid="a"><span brnSelectItemText>a</span></div>
					<div brnSelectItem value="b"><span brnSelectItemText>b</span></div>
				</div>
			</div>
		</div>
	`,
})
class KeptMountedHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('<Select.Trigger /> focus from the press that opens a kept-mounted aligned popup', () => {
	it('stays open when a real click reopens it, whether the popup is aligned before or after the focus of that click arrives', async () => {
		const fixture = TestBed.createComponent(KeptMountedHost);
		await settle(fixture);
		const trigger = get('trigger');
		await userEvent.click(trigger);
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('none');
		});
		get('a').click();
		await until(fixture, () => {
			expect(trigger.getAttribute('aria-expanded')).toBe('false');
		});
		await settle(fixture, 50);
		trigger.blur();
		expect(document.activeElement).toBe(document.body);
		expect(get('popup').isConnected).toBe(true);
		fixture.componentInstance.changes.length = 0;
		await userEvent.click(trigger);
		await settle(fixture, 50);

		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(positioner().getAttribute('data-side')).toBe('none');
		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([
			[true, 'trigger-press'],
		]);
	});
});
