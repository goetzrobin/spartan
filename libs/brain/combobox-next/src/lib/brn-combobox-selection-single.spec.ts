import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxInputValueChangeDetails } from '../index';
import { get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">outside</button>
		<div
			brnCombobox
			[open]="open()"
			[defaultValue]="initial"
			(openChangeDetails)="openChanges.push($event)"
			(openChangeComplete)="completed($event)"
			(valueChange)="picked($event)"
			(inputValueChangeDetails)="inputChanges.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class SingleHost {
	public initial: string | null = null;
	public selected: string | null = null;
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly items = signal<readonly string[]>(['apple', 'banana', 'cherry']);
	public readonly openChanges: BrnPopoverChangeDetails[] = [];
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];
	public shrinkOnClose = false;

	public picked(value: unknown): void {
		this.selected = typeof value === 'string' ? value : null;
	}

	public completed(open: boolean): void {
		if (this.shrinkOnClose && !open && this.selected !== null) this.items.set([this.selected]);
	}
}

function option(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(element) => element.textContent?.trim() === name,
	);
	if (found === undefined) throw new Error(`no option "${name}"`);
	return found;
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

function visibleNames(): readonly string[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
		.filter((element) => !element.hidden)
		.map((element) => element.textContent?.trim() ?? '');
}

describe('BrnCombobox single selection', () => {
	let fixture: ComponentFixture<SingleHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: SingleHost) => void = () => undefined): Promise<SingleHost> {
		fixture = TestBed.createComponent(SingleHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function opened(): Promise<void> {
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
	}

	async function closed(): Promise<void> {
		await until(fixture, () => {
			expect(shownOnPage(listbox())).toBe(false);
		});
	}

	it('fires onOpenChange once with reason item-press on mouse click [cbx-310]', async () => {
		const host = await mount();
		await userEvent.click(input());
		await opened();
		host.openChanges.length = 0;
		await userEvent.click(option('apple'));
		await closed();
		expect(host.openChanges).toHaveLength(1);
		expect(host.openChanges[0]?.open).toBe(false);
		expect(host.openChanges[0]?.reason).toBe('item-press');
		expect(host.openChanges[0]?.event instanceof MouseEvent).toBe(true);
	});

	it('fires onOpenChange once with reason item-press on Enter selection [cbx-311]', async () => {
		const host = await mount();
		await userEvent.click(input());
		await opened();
		await userEvent.keyboard('{ArrowDown}');
		host.openChanges.length = 0;
		await userEvent.keyboard('{Enter}');
		await closed();
		expect(host.openChanges).toHaveLength(1);
		expect(host.openChanges[0]?.open).toBe(false);
		expect(host.openChanges[0]?.reason).toBe('item-press');
		expect(host.openChanges[0]?.event instanceof KeyboardEvent).toBe(true);
	});

	it('should auto-close popup after selection when open state is uncontrolled [cbx-312]', async () => {
		await mount();
		await userEvent.click(get('trigger'));
		await opened();
		expect(input().getAttribute('aria-expanded')).toBe('true');
		await userEvent.click(option('apple'));
		await closed();
		expect(input().getAttribute('aria-expanded')).toBe('false');
	});

	it('syncs selected index when items change after close [cbx-313]', async () => {
		await mount((host) => {
			host.items.set(['Apple', 'Banana', 'Cherry']);
			host.shrinkOnClose = true;
		});
		await userEvent.click(input());
		await opened();
		await userEvent.click(option('Cherry'));
		await closed();
		await userEvent.click(input());
		await opened();
		expect(option('Cherry').hasAttribute('data-selected')).toBe(true);
	});

	it('should not auto-close popup when open state is controlled [cbx-314]', async () => {
		await mount((host) => host.open.set(true));
		await opened();
		await userEvent.click(option('apple'));
		await settle(fixture);
		expect(listbox()).not.toBeNull();
	});

	it('should show all items when query is empty with enhanced filter [cbx-315]', async () => {
		await mount((host) => host.open.set(true));
		await opened();
		expect(visibleNames()).toEqual(['apple', 'banana', 'cherry']);
	});

	it('should show all items when query matches current selection [cbx-316]', async () => {
		await mount((host) => (host.initial = 'apple'));
		await userEvent.click(get('trigger'));
		await opened();
		await userEvent.click(option('apple'));
		await closed();
		expect(input().value).toBe('apple');
		await userEvent.click(get('trigger'));
		await opened();
		expect(visibleNames()).toEqual(['apple', 'banana', 'cherry']);
	});

	it('should reset input value to selected value when popup closes without selection [cbx-317]', async () => {
		const host = await mount((setup) => (setup.initial = 'apple'));
		await userEvent.click(get('trigger'));
		await opened();
		await userEvent.click(option('apple'));
		await closed();
		expect(input().value).toBe('apple');
		await userEvent.click(get('trigger'));
		await userEvent.type(input(), 'xyz');
		expect(input().value).toBe('applexyz');
		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(input().value).toBe('apple');
		});
		expect(host.inputChanges.at(-1)?.value).toBe('apple');
		expect(host.inputChanges.at(-1)?.reason).toBe('none');
	});
});
