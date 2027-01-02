import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnMenuFilterChangeDetails, BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

const FOLDERS = ['Projects', 'Photos', 'Archive'];

const EXIT = `
	@keyframes brn-submenu-query-exit { to { opacity: 0; } }
	.exits[data-ending-style] { animation: brn-submenu-query-exit 10s linear !important; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem data-testid="rename">Rename</div>
				<div
					brnSubmenu
					brnMenuFilterProvider
					[filter]="external() ? null : undefined"
					[value]="value()"
					[defaultValue]="defaultValue()"
					(valueChangeDetails)="changed($event)"
				>
					<div brnSubmenuTrigger data-testid="folder-trigger">Move to</div>
					<div brnMenuPopup *brnMenuPortal data-testid="folder-popup" [class.exits]="exits()">
						<input brnMenuInput aria-label="Filter folders" data-testid="folder-input" />
						<div brnMenuList>
							@for (folder of folders(); track folder) {
								<div brnMenuItem data-folder>{{ folder }}</div>
							}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class QueryHost {
	public readonly external = signal(false);
	public readonly exits = signal(false);
	public readonly names = signal<readonly string[]>(FOLDERS);
	public readonly cancels = signal(false);
	public readonly value = signal<string | undefined>('');
	public readonly defaultValue = signal('');
	public readonly changes = vi.fn<(value: string, reason: string) => void>();
	public readonly folders = computed(() => {
		const query = this.external() ? (this.value() ?? '').toLowerCase() : '';
		return this.names().filter((folder) => folder.toLowerCase().includes(query));
	});

	public changed(details: BrnMenuFilterChangeDetails): void {
		this.changes(details.value, details.reason);
		if (this.cancels()) details.cancel();
		else if (this.value() !== undefined) this.value.set(details.value);
	}
}

const input = () => get('folder-input') as HTMLInputElement;
const shown = () =>
	[...document.querySelectorAll<HTMLElement>('[data-folder]')].flatMap((folder) =>
		folder.hidden ? [] : [folder.textContent.trim()],
	);

async function openSubmenu(setUp: (host: QueryHost) => void): Promise<ComponentFixture<QueryHost>> {
	const fixture = TestBed.createComponent(QueryHost);
	setUp(fixture.componentInstance);
	const style = document.createElement('style');
	style.textContent = EXIT;
	fixture.nativeElement.append(style);
	await settle(fixture);
	await until(fixture, () => expect(focused()).toBe('popup'));
	await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
	await until(fixture, () => expect(focused()).toBe('folder-input'));
	return fixture;
}

describe('the query of a filterable submenu', () => {
	it('shows what the app sets and reports what the user does [menu-367]', async () => {
		const fixture = await openSubmenu((host) => {
			host.value.set('pro');
		});
		expect(input().value).toBe('pro');
		expect(shown()).toEqual(['Projects']);
		await userEvent.clear(input());
		await settle(fixture);
		expect(fixture.componentInstance.changes).toHaveBeenLastCalledWith('', 'input-clear');
		expect(shown()).toEqual(FOLDERS);
	});

	it('stays as it is when the app cancels a change [menu-368]', async () => {
		const fixture = await openSubmenu((host) => {
			host.value.set(undefined);
			host.defaultValue.set('pro');
			host.cancels.set(true);
		});
		await press(fixture, 'x');
		expect(fixture.componentInstance.changes).toHaveBeenLastCalledWith('prox', 'input-change');
		expect(input().value).toBe('pro');
	});

	it('is emptied once when an item closes the whole menu [menu-369]', async () => {
		const fixture = await openSubmenu(() => undefined);
		await press(fixture, 'pr');
		expect(shown()).toEqual(['Projects']);
		await userEvent.click(document.querySelector<HTMLElement>('[data-folder]:not([hidden])') ?? document.body);
		await until(fixture, () => expect(find('popup')).toBeNull());
		await settle(fixture);
		expect(fixture.componentInstance.changes.mock.calls).toEqual([
			['p', 'input-change'],
			['pr', 'input-change'],
			['', 'popup-close'],
		]);
	});

	it('keeps the items the app filtered until the exit of the submenu ends [menu-370]', async () => {
		const fixture = await openSubmenu((host) => {
			host.external.set(true);
			host.exits.set(true);
		});
		const { changes } = fixture.componentInstance;
		await press(fixture, 'p');
		expect(shown()).toEqual(['Projects', 'Photos']);
		await press(fixture, '{Escape}');
		await until(fixture, () => expect(get('folder-popup').hasAttribute('data-ending-style')).toBe(true));
		expect(shown()).toEqual(['Projects', 'Photos']);
		expect(input().value).toBe('p');
		expect(changes).not.toHaveBeenCalledWith('', 'popup-close');
		for (const animation of get('folder-popup').getAnimations()) animation.finish();
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		await until(fixture, () => expect(changes).toHaveBeenLastCalledWith('', 'popup-close'));
	});

	it('filters items that come while the submenu animates out, and starts empty again [menu-235]', async () => {
		const fixture = await openSubmenu((host) => {
			host.value.set(undefined);
			host.exits.set(true);
		});
		await press(fixture, 'p{Escape}');
		await until(fixture, () => expect(get('folder-popup').hasAttribute('data-ending-style')).toBe(true));
		expect(input().value).toBe('p');
		fixture.componentInstance.names.set([...FOLDERS, 'Papers', 'Drafts']);
		await until(fixture, () => expect(shown()).toEqual(['Projects', 'Photos', 'Papers']));
		for (const animation of get('folder-popup').getAnimations()) animation.finish();
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(input().value).toBe('');
		expect(shown()).toEqual([...FOLDERS, 'Papers', 'Drafts']);
	});
});
