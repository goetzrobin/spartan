import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { type BrnMenuAutoHighlight, BrnMenuImports } from '../index';
import { activeItem, field, press, shownItems } from './brn-menu-filter-testing.test';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (rendered()) {
			<div
				brnMenu
				brnMenuFilterProvider
				defaultOpen
				[modal]="false"
				[skipDisabled]="true"
				[autoHighlight]="autoHighlight()"
				(valueChangeDetails)="changed($event.value, $event.reason)"
			>
				<div brnMenuPopup *brnMenuPortal data-testid="popup">
					<input brnMenuInput aria-label="Filter" data-testid="input" />
					<div brnMenuEmpty data-testid="empty">Nothing found</div>
					<div brnMenuList data-testid="list">
						<div brnMenuItem data-testid="delete">Delete</div>
						<div brnMenuItem data-testid="detach" [hidden]="detachHidden()" (click)="detached()">Detach</div>
						<div brnMenuItem>Rename</div>
						<div brnMenuGroup data-testid="group" [hidden]="groupHidden()">
							<div brnMenuItem>Zip</div>
						</div>
						<div brnMenuRadioGroup [disabled]="sortDisabled()">
							<div brnMenuRadioItem value="date">Sort by date</div>
						</div>
					</div>
				</div>
			</div>
		}
	`,
})
class HidingHost {
	public readonly rendered = signal(true);
	public readonly detachHidden = signal(true);
	public readonly groupHidden = signal(true);
	public readonly sortDisabled = signal(false);
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly detached = vi.fn<() => void>();
	public readonly changed = vi.fn<(value: string, reason: string) => void>();
}

describe('what the app changes in a filterable menu', () => {
	let fixture: ComponentFixture<HidingHost>;
	let host: HidingHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(HidingHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
	});

	describe('an item the app hides', () => {
		it('is not highlighted by a key, nor run by Enter', async () => {
			await press(fixture, 'de{ArrowDown}');
			expect(activeItem()).toBe('Delete');
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBeNull();
			await press(fixture, '{ArrowUp}');
			expect(activeItem()).toBe('Delete');
			await press(fixture, '{Enter}');
			expect(host.detached).not.toHaveBeenCalled();
		});

		it('does not count as a match for the empty text', async () => {
			await press(fixture, 'detach');
			expect(shownItems()).toEqual([]);
			expect(get('empty').textContent).toBe('Nothing found');
		});

		it('takes part, in its place in the document, once the app shows it', async () => {
			await press(fixture, 'de');
			expect(shownItems()).toEqual(['Delete']);
			host.detachHidden.set(false);
			await until(fixture, () => expect(shownItems()).toEqual(['Delete', 'Detach']));
			await press(fixture, '{ArrowDown}{ArrowDown}');
			expect(activeItem()).toBe('Detach');
			await press(fixture, '{Enter}');
			expect(host.detached).toHaveBeenCalledOnce();
		});

		it('loses the highlight when the app hides it', async () => {
			host.detachHidden.set(false);
			await settle(fixture);
			await press(fixture, 'det{ArrowDown}');
			expect(activeItem()).toBe('Detach');
			host.detachHidden.set(true);
			await until(fixture, () => expect(field().hasAttribute('aria-activedescendant')).toBe(false));
			expect(get('empty').textContent).toBe('Nothing found');
		});

		it('stays out with the group the app hides, and comes back with it', async () => {
			await press(fixture, 'zip');
			expect(get('group').checkVisibility()).toBe(false);
			expect(get('empty').textContent).toBe('Nothing found');
			host.groupHidden.set(false);
			await until(fixture, () => expect(get('group').checkVisibility()).toBe(true));
			await until(fixture, () => expect(get('empty').textContent).toBe(''));
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Zip');
		});
	});

	it('skips the items of a radio group once the app disables it', async () => {
		await press(fixture, 'sort');
		host.sortDisabled.set(true);
		await settle(fixture);
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBeNull();
	});

	it('highlights the first item as soon as autoHighlight becomes "always"', async () => {
		expect(activeItem()).toBeNull();
		host.autoHighlight.set('always');
		await settle(fixture);
		expect(activeItem()).toBe('Delete');
	});

	it('does not report a reset of the query when an open menu is removed', async () => {
		await press(fixture, 'de');
		host.changed.mockClear();
		host.rendered.set(false);
		await settle(fixture);
		expect(host.changed).not.toHaveBeenCalled();
	});
});
