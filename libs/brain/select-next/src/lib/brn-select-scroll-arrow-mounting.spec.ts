import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="true">
			<button brnSelectTrigger>Open</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup" style="height: 60px; overflow: auto; position: relative">
				<div brnSelectScrollUpArrow [keepMounted]="keep()" data-testid="up">▲</div>
				@for (item of items; track item) {
					<div brnSelectItem [value]="item" style="height: 30px">{{ item }}</div>
				}
				<div brnSelectScrollDownArrow [keepMounted]="keep()" data-testid="down">▼</div>
			</div>
		</div>
	`,
})
class MountingHost {
	public readonly keep = signal(false);
	public readonly items = ['a', 'b', 'c', 'd', 'e', 'f'];
}

describe('<Select.ScrollArrow /> prop: keepMounted', () => {
	it('measures the popup when it opens, so the arrow that can scroll shows without a scroll event', async () => {
		const fixture = TestBed.createComponent(MountingHost);
		await settle(fixture);

		expect(get('down').hasAttribute('data-visible')).toBe(true);
		expect(get('down').hasAttribute('hidden')).toBe(false);
		expect(get('up').hasAttribute('data-visible')).toBe(false);
	});

	it('hides an arrow that is not visible unless keepMounted is set', async () => {
		const fixture = TestBed.createComponent(MountingHost);
		await settle(fixture);
		expect(get('up').hasAttribute('hidden')).toBe(true);

		fixture.componentInstance.keep.set(true);
		await settle(fixture);

		expect(get('up').hasAttribute('hidden')).toBe(false);
		expect(get('up').hasAttribute('data-visible')).toBe(false);
	});

	it('shows the up arrow and hides the down arrow after a real scroll to the end', async () => {
		const fixture = TestBed.createComponent(MountingHost);
		await settle(fixture);

		get('popup').scrollTop = get('popup').scrollHeight;
		await settle(fixture);

		expect(get('up').hasAttribute('data-visible')).toBe(true);
		expect(get('down').hasAttribute('data-visible')).toBe(false);
	});
});
