import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnHoverOpenFocus, BrnPopover, BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="0" data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><button data-testid="inside">Inside</button></div>
		</div>
		<button data-testid="outside" style="position: fixed; bottom: 0; right: 0">Outside</button>
	`,
})
class HoverFocusHost {
	public readonly popover = viewChild.required(BrnPopover);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus of a hover open (%s)', (_mode, providers) => {
	async function hover(hoverOpenFocus: BrnHoverOpenFocus): Promise<ComponentFixture<HoverFocusHost>> {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(HoverFocusHost);
		await settle(fixture);
		fixture.componentInstance.popover().behavior.add({ hoverOpenFocus: () => hoverOpenFocus });
		await userEvent.hover(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		return fixture;
	}

	it('moves focus into the popup when its behavior asks for it, and not back when the pointer leaves', async () => {
		const fixture = await hover('initial');
		expect(document.activeElement).toBe(get('inside'));
		await userEvent.hover(get('outside'));
		await until(fixture, () => find('popup') === null);
		await settle(fixture);
		expect(document.activeElement).not.toBe(get('trigger'));
	});

	it('closes when focus moves out of the popup while the pointer still rests on the trigger', async () => {
		const fixture = await hover('initial');
		get('outside').focus();
		await until(fixture, () => find('popup') === null);
		expect(document.activeElement).toBe(get('outside'));
	});

	it('takes Tab on its trigger back into the popup after Shift+Tab, as for a pressed trigger', async () => {
		const fixture = await hover('initial');
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('trigger'));
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('inside'));
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('leaves focus where it is by default', async () => {
		await hover('none');
		expect(document.activeElement).toBe(document.body);
	});
});
