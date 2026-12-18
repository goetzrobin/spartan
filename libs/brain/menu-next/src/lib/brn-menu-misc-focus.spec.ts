import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnContextMenuImports } from '@spartan-ng/brain/context-menu-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Options</button>
			<div brnMenuPopup *brnMenuPortal aria-label="File actions" data-testid="menu">
				<button brnMenuItem data-testid="rename">Rename</button>
			</div>
		</div>
	`,
})
class LabelledHost {}

describe('BrnMenu label', () => {
	let fixture: ComponentFixture<LabelledHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(LabelledHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps its own aria-label instead of being labelled by the trigger [ngmenu-23]', async () => {
		get('trigger').click();
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});
		await settle(fixture);

		expect(get('menu').hasAttribute('aria-labelledby')).toBe(false);
		await expect.element(get('menu')).toHaveAccessibleName('File actions');
	});
});

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu>
			<div brnContextMenuTrigger tabindex="0" data-testid="area" style="height: 60px">Right-click me</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="cut">Cut</button>
				<button brnMenuItem data-testid="paste">Paste</button>
			</div>
		</div>
	`,
})
class ContextHost {}

describe('BrnMenu items in a context menu', () => {
	let fixture: ComponentFixture<ContextHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ContextHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('focuses the item the pointer moves over [ngmenu-124]', async () => {
		await userEvent.click(get('area'), { button: 'right' });
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});

		await userEvent.hover(get('paste'));
		await settle(fixture);

		expect(focused()).toBe('paste');
	});

	it('moves focus to the item whose label starts with the typed letter [ngmenu-266]', async () => {
		get('area').focus();
		await userEvent.keyboard('{ContextMenu}');
		await until(fixture, () => {
			expect(focused()).toBe('cut');
		});

		await userEvent.keyboard('p');
		await settle(fixture);

		expect(focused()).toBe('paste');
	});
});
