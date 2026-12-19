import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

function shown(element: HTMLElement | null): boolean {
	return element !== null && element.isConnected && element.checkVisibility();
}

function changeOf(details: BrnPopoverChangeDetails): string {
	return `${details.open}:${details.reason}`;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div #spot style="position: fixed; top: 40px; left: 300px; width: 10px; height: 10px"></div>
			<div
				brnMenu
				[defaultOpen]="true"
				[modal]="false"
				[anchor]="spot"
				[keepMounted]="keepMounted()"
				(openChangeDetails)="changes.push(_changeOf($event))"
			>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="more" [openOnHover]="false" [delay]="0">More</div>
						<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px">
							<div brnMenuItem data-testid="leaf">Leaf</div>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class LocalEscapeHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly keepMounted = signal(false);
	public readonly changes: string[] = [];
	protected readonly _changeOf = changeOf;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button #opener type="button" data-testid="open" (click)="anchor.set(opener)">Open</button>
		<div
			brnMenu
			[open]="anchor() !== null"
			[anchor]="anchor()"
			[keepMounted]="keepMounted()"
			(openChangeDetails)="changed($event)"
		>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="more" [openOnHover]="false" [delay]="0">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px">
						<div brnMenuItem data-testid="nested">Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class ExternalAnchorHost {
	public readonly anchor = signal<HTMLElement | null>(null);
	public readonly keepMounted = signal(false);
	public readonly changes: string[] = [];

	public changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(changeOf(details));
		if (!details.open) this.anchor.set(null);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #spot style="position: fixed; top: 40px; left: 300px; width: 10px; height: 10px"></div>
		<div
			brnMenu
			[defaultOpen]="true"
			[modal]="false"
			[anchor]="spot"
			(openChangeDetails)="changes.push(_changeOf($event))"
		>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
				<ng-container brnSubmenu [defaultOpen]="true" (openChangeComplete)="completed.push($event)">
					<div brnSubmenuTrigger data-testid="more" [openOnHover]="false">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px">
						<div brnMenuItem data-testid="nested">Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class InitiallyOpenSubmenuHost {
	public readonly changes: string[] = [];
	public readonly completed: boolean[] = [];
	protected readonly _changeOf = changeOf;
}

describe('BrnMenu without a trigger', () => {
	describe.each(['ltr', 'rtl'] as const)('%s', (dir) => {
		it.each([false, true])(
			'keeps a nested Escape and focus inside the menu, with keepMounted %s [menu-513]',
			async (keepMounted) => {
				const fixture = TestBed.createComponent(LocalEscapeHost);
				const host = fixture.componentInstance;
				host.dir.set(dir);
				host.keepMounted.set(keepMounted);
				await settle(fixture);
				const root = get('menu');
				get('more').focus();
				await settle(fixture);
				await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}');
				await until(fixture, () => {
					expect(focused()).toBe('leaf');
				});
				expect(host.changes).toEqual([]);
				expect(root.hasAttribute('data-open')).toBe(true);

				await userEvent.keyboard('{Escape}');
				await until(fixture, () => {
					expect(shown(find('leaf'))).toBe(false);
				});
				expect(focused()).toBe('more');
				expect(host.changes).toEqual([]);

				await userEvent.keyboard('{Escape}');
				await until(fixture, () => {
					expect(shown(find('menu'))).toBe(false);
				});
				expect(host.changes).toEqual(['false:escape-key']);
				expect(root.isConnected).toBe(keepMounted);
				fixture.destroy();
			},
		);
	});

	it.each([false, true])(
		'opens at an external anchor, closes from a nested item and opens again, with keepMounted %s [menu-514]',
		async (keepMounted) => {
			const fixture = TestBed.createComponent(ExternalAnchorHost);
			const host = fixture.componentInstance;
			host.keepMounted.set(keepMounted);
			await settle(fixture);
			const anchor = get('open');

			for (const round of [1, 2]) {
				await userEvent.click(anchor);
				await until(fixture, () => {
					expect(shown(find('more'))).toBe(true);
				});
				get('more').focus();
				await settle(fixture);
				await userEvent.keyboard('{ArrowRight}');
				await until(fixture, () => {
					expect(focused()).toBe('nested');
				});
				expect(host.changes).toEqual([]);

				await userEvent.click(get('nested'));
				await until(fixture, () => {
					expect(shown(find('menu'))).toBe(false);
				});
				expect(host.changes, `round ${round}`).toEqual(['false:item-press']);
				await until(fixture, () => {
					expect(document.activeElement).toBe(anchor);
				});
				host.changes.length = 0;
			}
			fixture.destroy();
		},
	);

	it('keeps an initially open submenu attached to the root [menu-516]', async () => {
		const fixture = TestBed.createComponent(InitiallyOpenSubmenuHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		await until(fixture, () => {
			expect(host.completed).toContain(true);
		});
		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2);
		expect(host.changes).toEqual([]);
		fixture.destroy();
	});
});
