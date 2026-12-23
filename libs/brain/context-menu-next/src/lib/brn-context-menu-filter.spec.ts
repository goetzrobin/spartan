import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuFilterProvider, BrnMenuInput } from '@spartan-ng/brain/menu-next';
import { vi } from 'vitest';
import { page } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

@Component({
	imports: [BrnContextMenuImports, BrnMenuFilterProvider, BrnMenuInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu brnMenuFilterProvider>
			<div brnContextMenuTrigger data-testid="area" style="width: 200px; height: 100px">Area</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuItem>Cut</div>
			</div>
		</div>
	`,
})
class FilterHost {}

const focused = () => document.activeElement?.getAttribute('data-testid') ?? null;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

describe('a context menu with a filter and no list', () => {
	it('keeps the focus on the popup after a long press, so no keyboard opens', async () => {
		const fixture = TestBed.createComponent(FilterHost);
		await settle(fixture);
		const area = page.getByTestId('area').element();
		const touch = new Touch({ identifier: 0, target: area, clientX: 50, clientY: 30 });
		area.dispatchEvent(new TouchEvent('touchstart', { touches: [touch], bubbles: true, cancelable: true }));
		await vi.waitFor(async () => {
			await settle(fixture);
			expect(focused()).toBe('menu');
		});
		await settle(fixture);
		expect(focused()).toBe('menu');
	});

	it('moves the focus into the input when a mouse opens it', async () => {
		const fixture = TestBed.createComponent(FilterHost);
		await settle(fixture);
		page
			.getByTestId('area')
			.element()
			.dispatchEvent(
				new PointerEvent('contextmenu', { clientX: 50, clientY: 30, button: 2, pointerType: 'mouse', bubbles: true }),
			);
		await vi.waitFor(async () => {
			await settle(fixture);
			expect(focused()).toBe('input');
		});
	});
});
