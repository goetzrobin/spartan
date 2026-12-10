import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { HlmContextMenuImports } from '../index';

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmContextMenu (openChange)="opens.push($event)">
			<div
				hlmContextMenuTrigger
				data-testid="area"
				style="position: fixed; top: 50px; left: 50px; width: 300px; height: 200px"
			>
				Area
			</div>
			<hlm-context-menu-content *hlmContextMenuPortal data-testid="content" style="display: block; width: 160px">
				<button hlmContextMenuItem data-testid="copy">Copy</button>
				<ng-container hlmContextMenuSub>
					<button hlmContextMenuSubTrigger data-testid="sub-trigger">More</button>
					<hlm-context-menu-sub-content *hlmContextMenuPortal data-testid="sub-content">
						<button hlmContextMenuItem data-testid="sub-item">Sub item</button>
					</hlm-context-menu-sub-content>
				</ng-container>
			</hlm-context-menu-content>
		</ng-container>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, 20));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe('HlmContextMenu', () => {
	beforeEach(async () => {
		await page.viewport(1000, 700);
	});

	it('opens at the pointer on right click with the slots and classes, and closes on an item click', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const event = new MouseEvent('contextmenu', {
			clientX: 120,
			clientY: 90,
			button: 2,
			bubbles: true,
			cancelable: true,
		});
		get('area').dispatchEvent(event);
		await settle(fixture);

		const content = get('content');
		const box = content.getBoundingClientRect();
		expect(event.defaultPrevented).toBe(true);
		expect(content.getAttribute('role')).toBe('menu');
		expect(content.getAttribute('data-slot')).toBe('context-menu-content');
		expect(content.className).toContain('spartan-context-menu-content');
		expect(content.className).toContain('spartan-context-menu-content-logical');
		expect(get('area').getAttribute('data-slot')).toBe('context-menu-trigger');
		expect(get('area').className).toContain('select-none');
		expect(get('copy').className).toContain('spartan-context-menu-item');
		expect(get('sub-trigger').className).toContain('spartan-context-menu-sub-trigger');
		expect(Math.round(box.left)).toBe(122);
		expect(Math.round(box.top)).toBe(85);

		get('copy').click();
		await settle(fixture);
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
		fixture.destroy();
	});
});
