import { ChangeDetectionStrategy, Component, type Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 60px 0 3000px">
			<div brnSelect [modal]="false" [alignItemWithTrigger]="false">
				<button brnSelectTrigger data-testid="trigger">Pick</button>
				<div brnSelectPopup *brnSelectPortal><div brnSelectItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class ScrollHost {}

async function openAndScroll(providers: Provider[]) {
	TestBed.configureTestingModule({ providers });
	const fixture = TestBed.createComponent(ScrollHost);
	await settle(fixture);
	await userEvent.click(get('trigger'));
	await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
	await settle(fixture, 50);
	window.scrollTo(0, 40);
	await settle(fixture, 200);
	expect(window.scrollY).toBe(40);
	return fixture;
}

describe('a select on a page that scrolls', () => {
	afterEach(() => {
		window.scrollTo(0, 0);
	});

	it('closes when the popover config says so, as scrollStrategy="close" did in 1.x', async () => {
		const fixture = await openAndScroll([provideBrnPopoverConfig({ scrollBehavior: 'close' })]);
		await until(fixture, () => expect(accessible('listbox')).toBeNull());
	});

	it('stays open without that config', async () => {
		await openAndScroll([]);
		expect(accessible('listbox')).not.toBeNull();
	});
});
