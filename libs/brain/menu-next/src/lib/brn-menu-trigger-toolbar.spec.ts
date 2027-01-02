import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports, BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div (keydown)="pressed($event.key)">
			<div brnCompositeRoot role="toolbar" orientation="horizontal" data-testid="toolbar">
				<button brnCompositeItem data-testid="first">First</button>
				<div brnMenu [modal]="false">
					<button brnCompositeItem brnMenuTrigger data-testid="open">Open</button>
					<div brnMenuPopup *brnMenuPortal="let _; container: inside() ? holder : null">
						<div brnMenuItem data-testid="item">Item</div>
					</div>
				</div>
				<button brnCompositeItem data-testid="last">Last</button>
				<div #holder></div>
			</div>
		</div>
	`,
})
class ToolbarHost {
	public readonly inside = signal(false);
	public readonly pressed = vi.fn<(key: string) => void>();
}

describe('a menu trigger in a toolbar', () => {
	it.each([
		['outside', false],
		['inside', true],
	] as const)(
		'keeps the arrow keys of a menu portaled %s it from moving its focus [menu-798]',
		async (_name, inside) => {
			const fixture = TestBed.createComponent(ToolbarHost);
			fixture.componentInstance.inside.set(inside);
			await settle(fixture);
			get('first').focus();
			await press(fixture, '{ArrowRight}');
			expect(focused()).toBe('open');
			await press(fixture, '{Enter}');
			await until(fixture, () => expect(focused()).toBe('item'));
			expect(get('toolbar').contains(get('item'))).toBe(inside);

			const { pressed } = fixture.componentInstance;
			pressed.mockClear();
			await userEvent.keyboard('{ArrowRight}');
			await settle(fixture);
			expect(focused()).toBe('item');
			await userEvent.keyboard('{F1}');
			await settle(fixture);
			expect(pressed.mock.calls).toEqual(inside ? [['F1']] : []);
		},
	);
});
