import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmDropdownMenuImports } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container
			hlmDropdownMenu
			hlmDropdownMenuFilterProvider
			[defaultOpen]="true"
			[modal]="false"
			[defaultValue]="defaultValue()"
			[filter]="startsWith"
			(valueChange)="changed($event)"
		>
			<button hlmDropdownMenuTrigger data-testid="trigger">Actions</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="content">
				<input hlmDropdownMenuInput aria-label="Filter actions" data-testid="input" />
				<button hlmDropdownMenuClear aria-label="Clear" data-testid="clear">x</button>
				<hlm-dropdown-menu-empty data-testid="empty">No actions found.</hlm-dropdown-menu-empty>
				<hlm-dropdown-menu-list data-testid="list">
					<hlm-dropdown-menu-group data-testid="group">
						<button hlmDropdownMenuItem data-testid="rename">Rename</button>
					</hlm-dropdown-menu-group>
					<button hlmDropdownMenuItem data-testid="delete">Delete</button>
					<button hlmDropdownMenuItem [hidden]="true" data-testid="hidden">Detach</button>
				</hlm-dropdown-menu-list>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class FilterHost {
	public readonly defaultValue = signal('');
	public readonly changed = vi.fn<(value: string) => void>();
	public readonly startsWith = (text: string, query: string) => text.toLowerCase().startsWith(query);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

describe('HlmDropdownMenuFilterProvider', () => {
	let fixture: ComponentFixture<FilterHost>;

	async function settle(): Promise<void> {
		for (let pass = 0; pass < 3; pass++) {
			fixture.detectChanges();
			await fixture.whenStable();
			await new Promise((resolve) => requestAnimationFrame(resolve));
		}
	}

	beforeEach(async () => {
		fixture = TestBed.createComponent(FilterHost);
		await settle();
		get('input').focus();
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('names each part with its slot and gives it its role', () => {
		for (const [part, slot] of [
			['input', 'dropdown-menu-input'],
			['clear', 'dropdown-menu-clear'],
			['list', 'dropdown-menu-list'],
			['empty', 'dropdown-menu-empty'],
		] as const) {
			expect(get(part).getAttribute('data-slot')).toBe(slot);
		}
		expect(get('content').getAttribute('role')).toBe('dialog');
		expect(get('list').getAttribute('role')).toBe('menu');
		expect(get('input').getAttribute('role')).toBe('searchbox');
		expect(get('empty').querySelector('[role="status"]')).not.toBeNull();
	});

	it('forwards the filter, hides what it leaves out, and reports the query', async () => {
		await userEvent.keyboard('de');
		await settle();
		expect(get('delete').checkVisibility()).toBe(true);
		expect(get('rename').checkVisibility()).toBe(false);
		expect(get('group').checkVisibility()).toBe(false);
		expect(fixture.componentInstance.changed).toHaveBeenLastCalledWith('de');
	});

	it('shows the empty text only while nothing matches, and clears the query', async () => {
		expect(get('empty').textContent.trim()).toBe('');
		expect(get('clear').checkVisibility()).toBe(false);
		await userEvent.keyboard('zz');
		await settle();
		expect(get('empty').textContent.trim()).toBe('No actions found.');
		expect(get('clear').checkVisibility()).toBe(true);
		await userEvent.click(get('clear'));
		await settle();
		expect(get('input')).toHaveProperty('value', '');
		expect(get('rename').checkVisibility()).toBe(true);
	});

	it('keeps an item the app hides hidden', () => {
		expect(get('hidden').hidden).toBe(true);
	});
});
