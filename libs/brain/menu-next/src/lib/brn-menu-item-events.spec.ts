import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import {
	BrnMenuRadioGroup,
	type BrnMenuCheckboxItemChangeDetails,
	type BrnMenuRadioGroupChangeDetails,
} from './brn-menu-checks';
import { find, focused, get, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div
					brnMenuCheckboxItem
					data-testid="checkbox"
					(checkedChangeDetails)="checkedDetails($event)"
					(checkedChange)="checks.push($event)"
				>
					Item
				</div>
				<div
					brnMenuRadioGroup
					[defaultValue]="0"
					(valueChangeDetails)="valueDetails($event)"
					(valueChange)="values.push($event)"
				>
					<div brnMenuRadioItem [value]="0" data-testid="zero">Zero</div>
					<div brnMenuRadioItem [value]="1" data-testid="one">One</div>
				</div>
			</div>
		</div>
	`,
})
class CancelHost {
	public readonly group = viewChild.required<BrnMenuRadioGroup<number>>(BrnMenuRadioGroup);
	public readonly cancels = signal(true);
	public readonly checks: boolean[] = [];
	public readonly values: number[] = [];
	public readonly details: string[] = [];

	public checkedDetails(details: BrnMenuCheckboxItemChangeDetails): void {
		this.details.push(`checked:${details.checked}:${details.reason}:${details.event.type}`);
		if (this.cancels()) details.cancel();
	}

	public valueDetails(details: BrnMenuRadioGroupChangeDetails<number>): void {
		this.details.push(`value:${details.value}:${details.reason}:${details.event.type}`);
		if (this.cancels()) details.cancel();
	}
}

describe('BrnMenu change details', () => {
	let fixture: ComponentFixture<CancelHost>;
	let host: CancelHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(CancelHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not toggle when `onCheckedChange` cancels the event [menu-141]', async () => {
		const item = get('checkbox');
		await userEvent.click(item);
		await settle(fixture);
		expect(item.getAttribute('aria-checked')).toBe('false');
		expect(item.hasAttribute('data-checked')).toBe(false);
		expect(host.details).toEqual(['checked:true:item-press:click']);
		expect(host.checks).toEqual([]);
	});

	it('toggles and reports the change when the details are not cancelled', async () => {
		host.cancels.set(false);
		const item = get('checkbox');
		await userEvent.click(item);
		await settle(fixture);
		expect(item.getAttribute('aria-checked')).toBe('true');
		expect(host.details).toEqual(['checked:true:item-press:click']);
		expect(host.checks).toEqual([true]);
	});

	it('does not select when `onValueChange` cancels the event [menu-497]', async () => {
		await userEvent.click(get('one'));
		await settle(fixture);
		expect(get('one').getAttribute('aria-checked')).toBe('false');
		expect(get('zero').getAttribute('aria-checked')).toBe('true');
		expect(host.details).toEqual(['value:1:item-press:click']);
		expect(host.values).toEqual([]);
	});

	it('selects from code without change details', async () => {
		host.group().select(1);
		await settle(fixture);
		expect(get('one').getAttribute('aria-checked')).toBe('true');
		expect(host.details).toEqual([]);
		expect(host.values).toEqual([1]);
	});

	it('selects and reports the change when the details are not cancelled', async () => {
		host.cancels.set(false);
		await userEvent.click(get('one'));
		await settle(fixture);
		expect(get('one').getAttribute('aria-checked')).toBe('true');
		expect(host.values).toEqual([1]);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true" [highlightItemOnHover]="false">
			<button brnMenuTrigger>Open</button>
			<div brnMenuContent *brnMenuPortal>
				<input aria-label="Start" data-testid="start" />
				<div
					brnMenuItem
					[closeOnClick]="false"
					data-testid="div-item"
					(mouseup)="atMouseUp.push(focusedId())"
					(click)="atClick.push(focusedId())"
				>
					Item
				</div>
				<button
					brnMenuItem
					type="button"
					[closeOnClick]="false"
					data-testid="button-item"
					(mouseup)="atMouseUp.push(focusedId())"
					(click)="atClick.push(focusedId())"
				>
					Button item
				</button>
			</div>
		</div>
	`,
})
class NativePressHost {
	public readonly atMouseUp: (string | null)[] = [];
	public readonly atClick: (string | null)[] = [];

	public focusedId(): string | null {
		return focused();
	}
}

describe('BrnMenu item press', () => {
	it.each(['div-item', 'button-item'])(
		'native press focuses a %s before mouseup and click without hover focus [menu-399]',
		async (id) => {
			const fixture = TestBed.createComponent(NativePressHost);
			await settle(fixture);
			await userEvent.click(get('start'));
			expect(focused()).toBe('start');
			await userEvent.click(get(id));
			await settle(fixture);
			expect(fixture.componentInstance.atMouseUp).toEqual([id]);
			expect(fixture.componentInstance.atClick).toEqual([id]);
			fixture.destroy();
		},
	);
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [finalFocus]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item" (click)="editor.focus()">Focus editor</div>
			</div>
		</div>
		<textarea #editor aria-label="Editor" data-testid="editor"></textarea>
	`,
})
class FocusMoveHost {}

describe('BrnMenu item that moves focus', () => {
	it.each(['mouse', 'Enter'])('preserves focus moved by onClick after %s activation [menu-400]', async (press) => {
		const fixture = TestBed.createComponent(FocusMoveHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(focused()).not.toBe('editor');
		if (press === 'Enter') {
			get('item').focus();
			await userEvent.keyboard('{Enter}');
		} else {
			await userEvent.click(get('item'));
		}
		await settle(fixture);
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('editor');
		fixture.destroy();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" (openChangeDetails)="changes.push($event)">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item" (click)="clicks.push($event)">Item</div>
			</div>
		</div>
	`,
})
class ItemPressEventHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
	public readonly clicks: MouseEvent[] = [];
}

describe('BrnMenu change details event', () => {
	it('carries the click of the item that closed the menu, as Base UI passes the native event', async () => {
		const fixture = TestBed.createComponent(ItemPressEventHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await userEvent.click(get('item'));
		await settle(fixture);
		expect(find('menu')).toBeNull();
		const host = fixture.componentInstance;
		expect(host.changes.map(({ open, reason }) => `${open}:${reason}`)).toEqual([
			'true:trigger-press',
			'false:item-press',
		]);
		expect(host.clicks).toHaveLength(1);
		expect(host.changes[1]?.event).toBe(host.clicks[0]);
		fixture.destroy();
	});
});
