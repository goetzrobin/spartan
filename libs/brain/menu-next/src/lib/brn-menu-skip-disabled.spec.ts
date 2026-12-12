import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { focused, get, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [brnMenuSkipDisabled]="skip()">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal>
				<div brnMenuItem data-testid="first">First</div>
				<div brnMenuItem disabled data-testid="disabled">Disabled</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuContent *brnMenuPortal>
						<div brnMenuItem data-testid="sub-first">Sub first</div>
						<div brnMenuItem disabled data-testid="sub-disabled">Sub disabled</div>
						<div brnMenuItem data-testid="sub-last">Sub last</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class SkipHost {
	public readonly skip = signal(true);
}

describe('BrnMenuSkipDisabled', () => {
	let fixture: ComponentFixture<SkipHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SkipHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('makes the arrow keys skip disabled items, in submenus too', async () => {
		get('trigger').focus();
		await press('{Enter}');
		expect(focused()).toBe('first');
		await press('{ArrowDown}');
		expect(focused()).toBe('more');
		await press('{ArrowRight}');
		expect(focused()).toBe('sub-first');
		await press('{ArrowDown}');
		expect(focused()).toBe('sub-last');
	});

	it('stops on disabled items when it is off, as by default', async () => {
		fixture.componentInstance.skip.set(false);
		await settle(fixture);
		get('trigger').focus();
		await press('{Enter}');
		await press('{ArrowDown}');
		expect(focused()).toBe('disabled');
	});
});
