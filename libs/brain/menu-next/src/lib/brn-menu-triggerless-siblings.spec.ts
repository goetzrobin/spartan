import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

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
		<div #spot style="position: fixed; top: 40px; left: 300px; width: 10px; height: 10px"></div>
		<div
			brnMenu
			[defaultOpen]="true"
			[modal]="false"
			[anchor]="spot"
			(openChangeDetails)="changes.push(_changeOf($event))"
		>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
				<div brnMenuItem data-testid="plain">Plain</div>
				<ng-container brnSubmenu (openChangeDetails)="firstChanges.push(_changeOf($event))">
					<div brnSubmenuTrigger data-testid="first" [openOnHover]="hover()" [delay]="0">First</div>
					<div brnMenuPopup *brnMenuPortal style="min-width: 120px">
						<div brnMenuItem data-testid="first-item">First item</div>
					</div>
				</ng-container>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="second" [openOnHover]="hover()" [delay]="0">Second</div>
					<div brnMenuPopup *brnMenuPortal style="min-width: 120px">
						<div brnMenuItem data-testid="second-item">Second item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class SiblingSubmenusHost {
	public readonly hover = signal(false);
	public readonly changes: string[] = [];
	public readonly firstChanges: string[] = [];
	protected readonly _changeOf = changeOf;
}

describe('BrnMenu without a trigger, with sibling submenus', () => {
	it.each(['click', 'hover'] as const)(
		'closes a sibling submenu without closing the root on %s [menu-515]',
		async (method) => {
			const fixture = TestBed.createComponent(SiblingSubmenusHost);
			const host = fixture.componentInstance;
			host.hover.set(method === 'hover');
			await settle(fixture);
			const act = (element: HTMLElement) => (method === 'hover' ? userEvent.hover(element) : userEvent.click(element));

			get('first').focus();
			await settle(fixture);
			await act(get('first'));
			await until(fixture, () => {
				expect(shown(find('first-item'))).toBe(true);
			});
			host.firstChanges.length = 0;

			await act(get('second'));
			await until(fixture, () => {
				expect(shown(find('second-item'))).toBe(true);
			});
			await until(fixture, () => {
				expect(shown(find('first-item'))).toBe(false);
			});
			expect(host.firstChanges).toEqual(['false:sibling-open']);
			expect(host.changes).toEqual([]);
			fixture.destroy();
		},
	);

	it('closes an open submenu as sibling-open, not focus-out, when the pointer moves onto another row', async () => {
		const fixture = TestBed.createComponent(SiblingSubmenusHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('first'));
		await until(fixture, () => {
			expect(shown(find('first-item'))).toBe(true);
		});
		host.firstChanges.length = 0;

		const plain = get('plain');
		const box = plain.getBoundingClientRect();
		plain.dispatchEvent(
			new PointerEvent('pointermove', {
				bubbles: true,
				pointerType: 'mouse',
				clientX: box.left + box.width / 2,
				clientY: box.top + box.height / 2,
				movementX: 1,
			}),
		);
		await until(fixture, () => {
			expect(shown(find('first-item'))).toBe(false);
		});
		expect(document.activeElement).toBe(plain);
		expect(host.firstChanges).toEqual(['false:sibling-open']);
		expect(host.changes).toEqual([]);
		fixture.destroy();
	});
});
