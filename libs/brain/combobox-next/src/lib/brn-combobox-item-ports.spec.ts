import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[defaultOpen]="defaultOpen()"
			[defaultValue]="defaultValue()"
			[disabled]="disabled()"
			[multiple]="multiple()"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div
							brnComboboxItem
							[value]="item"
							[disabled]="item === disabledItem()"
							[attr.data-testid]="item"
							(click)="clicks.push(item)"
						>
							{{ item }}
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ItemHost {
	public readonly defaultOpen = signal(false);
	public readonly defaultValue = signal<unknown>(null);
	public readonly disabled = signal(false);
	public readonly multiple = signal(false);
	public readonly disabledItem = signal<string | null>(null);
	public readonly items = signal<readonly string[]>(['one', 'two']);
	public readonly clicks: string[] = [];
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

describe('BrnComboboxItem', () => {
	let fixture: ComponentFixture<ItemHost>;

	async function create(setup: (host: ItemHost) => void = () => undefined): Promise<ItemHost> {
		fixture = TestBed.createComponent(ItemHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('selects item and closes in single mode [cbx-144]', async () => {
		await create((host) => host.defaultOpen.set(true));
		get('two').click();
		await until(fixture, () => {
			expect(input().value).toBe('two');
			expect(listbox()).toBeNull();
		});
	});

	it('calls onClick when clicked with a pointer [cbx-145]', async () => {
		const host = await create((setup) => setup.items.set(['apple', 'banana']));
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.click(get('banana'));
		expect(host.clicks.length).toBe(1);
	});

	it('calls onClick when selected with Enter key (via root interaction) [cbx-146]', async () => {
		const host = await create();
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		expect(host.clicks.length).toBe(1);
	});

	it('does not select disabled item [cbx-148]', async () => {
		await create((host) => {
			host.defaultOpen.set(true);
			host.disabledItem.set('two');
		});
		get('two').click();
		await settle(fixture);
		expect(input().value).toBe('');
	});

	it('inherits the disabled state from the root [cbx-149]', async () => {
		const host = await create((setup) => {
			setup.defaultOpen.set(true);
			setup.disabled.set(true);
			setup.items.set(['one']);
		});
		const item = get('one');
		expect(item.hasAttribute('data-disabled')).toBe(true);
		item.click();
		await settle(fixture);
		expect(host.clicks).toEqual([]);
		expect(input().value).toBe('');
	});

	it('Enter selects highlighted item [cbx-150]', async () => {
		await create();
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(input().value).toBe('one');
			expect(listbox()).toBeNull();
		});
	});

	it('prevents default on mousedown so pointer selection does not steal input focus [cbx-152]', async () => {
		await create((host) => host.defaultOpen.set(true));
		const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
		get('two').dispatchEvent(mouseDown);
		expect(mouseDown.defaultPrevented).toBe(true);
	});

	it('multiple mode toggles selection and stays open [cbx-153]', async () => {
		await create((host) => {
			host.multiple.set(true);
			host.items.set(['a', 'b']);
		});
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.click(get('a'));
		await until(fixture, () => {
			expect(get('a').getAttribute('aria-selected')).toBe('true');
		});
		expect(listbox()).not.toBeNull();
		await userEvent.click(get('a'));
		await until(fixture, () => {
			expect(get('a').getAttribute('aria-selected')).not.toBe('true');
		});
	});

	it('reflects selected value with aria-selected when reopening [cbx-154]', async () => {
		await create((host) => host.defaultValue.set('two'));
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
			expect(get('two').getAttribute('aria-selected')).toBe('true');
		});
	});
});
