import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuSkipDisabled } from '@spartan-ng/brain/menu-next';
import { userEvent } from 'vitest/browser';
import { BrnContextMenuImports } from '../index';

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) =>
			requestAnimationFrame(() => {
				resolve();
			}),
		);
	}
}

@Component({
	imports: [BrnContextMenuImports, BrnMenuSkipDisabled],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu brnMenuSkipDisabled>
			<div brnContextMenuTrigger data-testid="area" style="height: 200px">Right-click me</div>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="first">First</div>
				<div brnMenuItem disabled data-testid="disabled">Disabled</div>
				<div brnMenuItem data-testid="third">Third</div>
			</div>
		</div>
	`,
})
class SkipDisabledHost {}

describe('BrnContextMenu with brnMenuSkipDisabled', () => {
	it('should skip disabled items during keyboard navigation [ngctx-45]', async () => {
		const fixture = TestBed.createComponent(SkipDisabledHost);
		await settle(fixture);
		const area = get('area');
		const box = area.getBoundingClientRect();
		area.dispatchEvent(
			new PointerEvent('contextmenu', {
				clientX: box.left + 20,
				clientY: box.top + 20,
				button: 2,
				pointerType: 'mouse',
				bubbles: true,
				cancelable: true,
			}),
		);
		await settle(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('first'));
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('third'));
		await userEvent.keyboard('{ArrowUp}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('first'));
		fixture.destroy();
	});
});
