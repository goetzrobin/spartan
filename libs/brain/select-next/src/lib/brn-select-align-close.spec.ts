import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select align close spec: the popup has no positioner.');
	return element;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<div
				brnSelect
				defaultOpen
				defaultValue="a"
				[alignItemWithTrigger]="align()"
				(openChangeDetails)="changes.push($event)"
			>
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="a" data-testid="a"><span brnSelectItemText>a</span></div>
					<div brnSelectItem value="b"><span brnSelectItemText>b</span></div>
				</div>
			</div>
		</div>
	`,
})
class DefaultOpenHost {
	public readonly align = signal(true);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

async function render(align: boolean): Promise<ComponentFixture<DefaultOpenHost>> {
	const fixture = TestBed.createComponent(DefaultOpenHost);
	fixture.componentInstance.align.set(align);
	await settle(fixture);
	await until(fixture, () => {
		expect(positioner().getAttribute('data-side')).toBe(align ? 'none' : 'bottom');
		expect(get('popup').contains(document.activeElement)).toBe(true);
	});
	return fixture;
}

describe('<Select.Popup /> closing an aligned popup', () => {
	it('closes the aligned popup when the window is resized [sel-156]', async () => {
		const fixture = await render(true);

		window.dispatchEvent(new UIEvent('resize'));

		await until(fixture, () => {
			expect(accessible('listbox')).toBe(null);
		});
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([
			[false, 'window-resize'],
		]);
	});

	it('keeps a popup that is not aligned open when the window is resized', async () => {
		const fixture = await render(false);

		window.dispatchEvent(new UIEvent('resize'));
		await settle(fixture, 50);

		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(fixture.componentInstance.changes).toEqual([]);
	});
});

describe('<Select.Trigger /> focus while the popup is open', () => {
	it('closes an aligned popup when focus lands on the trigger so it is not obscured [sel-370]', async () => {
		const fixture = await render(true);
		const trigger = get('trigger');

		trigger.focus();

		await until(fixture, () => {
			expect(trigger.getAttribute('aria-expanded')).toBe('false');
		});
		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([[false, 'none']]);
		expect(document.activeElement).toBe(trigger);
	});

	it('keeps a non-aligned popup open when focus lands on the trigger [sel-371]', async () => {
		const fixture = await render(false);
		const trigger = get('trigger');

		trigger.focus();
		await settle(fixture, 50);

		await until(fixture, () => {
			expect(trigger.getAttribute('aria-expanded')).toBe('true');
		});
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('keeps an aligned popup open when the press that opens it focuses the trigger', async () => {
		const fixture = await render(true);
		get('a').click();
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});
		await settle(fixture, 50);
		get('trigger').blur();
		expect(document.activeElement).toBe(document.body);
		fixture.componentInstance.changes.length = 0;

		await userEvent.click(get('trigger'));
		await settle(fixture, 50);

		expect(document.activeElement === get('trigger') || get('popup').contains(document.activeElement)).toBe(true);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([
			[true, 'trigger-press'],
		]);
	});
});
