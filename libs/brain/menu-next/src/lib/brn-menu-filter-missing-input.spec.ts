import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnMenuImports, createBrnMenuHandle } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider defaultOpen [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuList>
					<div brnMenuItem data-testid="rename">Rename</div>
					<div brnMenuItem data-testid="delete">Delete</div>
				</div>
			</div>
		</div>
	`,
})
class MenuWithoutInput {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" data-testid="trigger">Actions</button>
		<div brnMenu brnMenuFilterProvider [handle]="handle" defaultOpen [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList><div brnMenuItem>Rename</div></div>
			</div>
		</div>
	`,
})
class MenuWithDetachedTrigger {
	public readonly handle = createBrnMenuHandle();
}

describe('BrnMenu with a filter and no input', () => {
	const warned = vi.fn<(message: string) => void>();

	beforeEach(() => {
		warned.mockClear();
		vi.spyOn(console, 'warn').mockImplementation(warned);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('warns when it opens [menu-178]', async () => {
		const fixture = TestBed.createComponent(MenuWithoutInput);
		await settle(fixture);
		await until(fixture, () => expect(warned).toHaveBeenCalled());
		expect(warned.mock.calls[0]?.[0]).toContain('opened without a brnMenuInput');
	});

	it('does not warn with an input and a detached trigger [menu-179]', async () => {
		const fixture = TestBed.createComponent(MenuWithDetachedTrigger);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
		expect(warned).not.toHaveBeenCalled();
	});

	it('highlights an item without giving it the focus, as with an input', async () => {
		const fixture = TestBed.createComponent(MenuWithoutInput);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('popup'));
		await press(fixture, '{ArrowDown}');
		expect(get('rename').hasAttribute('data-highlighted')).toBe(true);
		expect(focused()).toBe('popup');
	});
});
