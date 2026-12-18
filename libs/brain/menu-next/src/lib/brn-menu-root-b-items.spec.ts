import {
	ChangeDetectionStrategy,
	Component,
	Injector,
	afterNextRender,
	inject,
	signal,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="before" aria-label="Before" />
		<div brnMenu [modal]="false" keepMounted>
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnMenuItem data-testid="item-2">Item 2</div>
			</div>
		</div>
		<input data-testid="after" aria-label="After" />
	`,
})
class KeptHost {
	public readonly menu = viewChild.required(BrnMenu);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChange)="changed($event)" (openChangeComplete)="completed($event)">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="library">Add to Library</div>
				@if (!filtered()) {
					<div brnMenuItem>Add to Playlist</div>
					<div brnMenuItem>Play Next</div>
					<div brnMenuItem>Play Last</div>
				}
				<div brnMenuItem data-testid="favorite">Favorite</div>
				<div brnMenuItem data-testid="share">Share</div>
			</div>
		</div>
	`,
})
class DynamicHost {
	public readonly filtered = signal(false);

	public changed(open: boolean): void {
		if (open) void Promise.resolve().then(() => this.filtered.set(true));
	}

	public completed(open: boolean): void {
		if (!open) this.filtered.set(false);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="earlier">Earlier</button>
			<div brnMenuPopup *brnMenuPortal data-testid="earlier-menu">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div data-testid="list">
			@for (row of rows(); track row) {
				<div>
					<div brnMenu>
						<button brnMenuTrigger [attr.data-testid]="row">{{ row }}</button>
						<div brnMenuPopup *brnMenuPortal>
							<div brnMenuItem [attr.data-testid]="'delete-' + row" (click)="remove(row)">Delete</div>
						</div>
					</div>
				</div>
			}
		</div>
	`,
})
class RowsHost {
	private readonly _injector = inject(Injector);
	public readonly rows = signal(['row-1', 'row-2']);
	public readonly refocus = signal(false);

	public remove(row: string): void {
		this.rows.update((rows) => rows.filter((item) => item !== row));
		if (this.refocus()) {
			afterNextRender(() => get('list').querySelector('button')?.focus(), { injector: this._injector });
		}
	}
}

describe('BrnMenu root items', () => {
	it('leaves no tabbable item behind after a tab out of a kept-mounted menu [menu-87]', async () => {
		const fixture = TestBed.createComponent(KeptHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(focused()).toBe('item-1');
		});
		expect(get('item-1').getAttribute('tabindex')).toBe('0');
		await userEvent.tab();
		await until(fixture, () => {
			expect(focused()).toBe('after');
		});
		fixture.componentInstance.menu().api.close();
		await until(fixture, () => {
			expect(get('menu').hasAttribute('data-open')).toBe(false);
		});
		expect(get('item-1').getAttribute('tabindex')).toBe('-1');
		fixture.destroy();
	});

	it('skips items removed while the menu is open when navigating [menu-98]', async () => {
		const fixture = TestBed.createComponent(DynamicHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
			expect(fixture.componentInstance.filtered()).toBe(true);
		});
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(focused()).toBe('library');
		fixture.destroy();
	});

	it.each([
		{ name: 'keeps focus where the app moved it', refocus: true },
		{ name: 'does not move focus to an element focused earlier', refocus: false },
	])('$name when the trigger is removed with its open menu [menu-99]', async ({ refocus }) => {
		const fixture = TestBed.createComponent(RowsHost);
		fixture.componentInstance.refocus.set(refocus);
		await settle(fixture);
		await userEvent.click(get('earlier'));
		await until(fixture, () => {
			expect(find('earlier-menu')).not.toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('earlier-menu')).toBeNull();
		});
		expect(focused()).toBe('earlier');
		await userEvent.click(get('row-1'));
		await until(fixture, () => {
			expect(find('delete-row-1')).not.toBeNull();
		});
		await userEvent.click(get('delete-row-1'));
		await settle(fixture);
		expect(find('row-1')).toBeNull();
		if (refocus) expect(focused()).toBe('row-2');
		else expect(document.activeElement).toBe(document.body);
		fixture.destroy();
	});
});
