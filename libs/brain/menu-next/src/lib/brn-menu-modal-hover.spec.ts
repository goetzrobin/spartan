import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { centre, find, get, settle, until } from './brn-menu-testing.test';

const EXIT_MS = 300;

const exitCss = `
	[data-testid='menu'][data-ending-style] { animation: brn-menu-hover-modal-exit ${EXIT_MS}ms !important; }
	@keyframes brn-menu-hover-modal-exit { from { opacity: 1; } to { opacity: 0; } }
`;

function isInert(element: Element): boolean {
	const at = centre(element);
	const hit = document.elementFromPoint(at.x, at.y);
	return hit === null || !element.contains(hit);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="page-button">Page</button>
		<div style="height: 40px"></div>
		<div brnMenu>
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="item">Item</button>
			</div>
		</div>
	`,
})
class HoverModalHost {}

describe('BrnMenu modal with a trigger that also opens on hover', () => {
	let fixture: ComponentFixture<HoverModalHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(HoverModalHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('is never modal when it opens on hover [ngmenu-174]', async () => {
		await userEvent.hover(get('trigger'));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});

		expect(isInert(get('page-button'))).toBe(false);
	});

	it('is modal when a menu that also opens on hover is opened by a click [ngmenu-175]', async () => {
		await userEvent.hover(get('trigger'));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('menu')).toBeNull();
		});

		get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});
		await settle(fixture);

		expect(isInert(get('page-button'))).toBe(true);
	});

	describe('during its exit animation', () => {
		const style = document.createElement('style');

		beforeAll(() => {
			style.textContent = exitCss;
			document.head.append(style);
		});

		afterAll(() => {
			style.remove();
		});

		it('is not modal when the pointer brings it back on hover [ngmenu-178]', async () => {
			get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
			await until(fixture, () => {
				expect(find('menu')).not.toBeNull();
			});
			await settle(fixture);
			expect(isInert(get('page-button'))).toBe(true);
			const menu = get('menu');
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(menu.hasAttribute('data-ending-style')).toBe(true);
			});

			get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));

			await until(fixture, () => {
				expect(menu.hasAttribute('data-ending-style')).toBe(false);
			});
			expect(isInert(get('page-button'))).toBe(false);
		});
	});
});
