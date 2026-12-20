import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxHighlightDetails } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="$event.preventDefault(); submits.push($event)">
			<div
				brnCombobox
				[readOnly]="readOnly()"
				[defaultOpen]="defaultOpen()"
				(valueChange)="values.push($event)"
				(inputValueChange)="inputs.push($event)"
				(itemHighlighted)="highlights.push($event)"
			>
				<input brnComboboxInput data-testid="input" />
				<button brnComboboxTrigger data-testid="trigger">Open</button>
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList data-testid="list">
						<div brnComboboxItem value="a" data-testid="a">a</div>
						<div brnComboboxItem value="b" data-testid="b">b</div>
					</div>
				</div>
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ReadOnlyHost {
	public readonly readOnly = signal(true);
	public readonly defaultOpen = signal(false);
	public readonly values: unknown[] = [];
	public readonly inputs: string[] = [];
	public readonly submits: Event[] = [];
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple readOnly [defaultValue]="['a', 'b']">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxChips>
				<div brnComboboxChip data-testid="chip-a">
					a
					<button brnComboboxChipRemove data-testid="remove-a">x</button>
				</div>
				<div brnComboboxChip data-testid="chip-b">
					b
					<button brnComboboxChipRemove data-testid="remove-b">x</button>
				</div>
			</div>
		</div>
	`,
})
class ReadOnlyChipsHost {}

describe('BrnCombobox readOnly, ported from ComboboxRoot.test.tsx and ComboboxTrigger.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function mount(setup: (host: ReadOnlyHost) => void = () => undefined): Promise<ComponentFixture<ReadOnlyHost>> {
		const created = TestBed.createComponent(ReadOnlyHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created;
	}

	async function opened(created: ComponentFixture<unknown>): Promise<void> {
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
	}

	async function highlightedFirst(created: ComponentFixture<unknown>): Promise<void> {
		await opened(created);
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(get('a').hasAttribute('data-highlighted')).toBe(true);
		});
	}

	it('should render readOnly state on the input [cbx-416]', async () => {
		await mount();
		expect(input().getAttribute('aria-readonly')).toBe('true');
		expect(input().hasAttribute('readonly')).toBe(true);
	});

	it('should expose aria-autocomplete="none" when readOnly [cbx-417]', async () => {
		await mount();
		expect(input().getAttribute('aria-autocomplete')).toBe('none');
	});

	it('should open the popup from the input and the trigger when readOnly [cbx-418]', async () => {
		const created = await mount();
		await opened(created);
		expect(get('list').getAttribute('aria-readonly')).toBe('true');
		await userEvent.keyboard('{Escape}');
		await until(created, () => {
			expect(find('list')).toBeNull();
		});
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
	});

	it('should browse the items with the arrow keys when readOnly [cbx-419]', async () => {
		const created = await mount();
		await highlightedFirst(created);
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(get('b').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('should not change the input value when typing while readOnly [cbx-420]', async () => {
		const created = await mount();
		await userEvent.type(input(), 'a');
		await settle(created);
		expect(input().value).toBe('');
		expect(created.componentInstance.inputs).toEqual([]);
	});

	it('should prevent value changes when readOnly with items [cbx-422]', async () => {
		const created = await mount((host) => host.defaultOpen.set(true));
		await userEvent.click(get('a'));
		await settle(created);
		expect(created.componentInstance.values).toEqual([]);
	});

	it('should not submit the form with Enter on a highlighted item when readOnly [cbx-423]', async () => {
		const created = await mount();
		await highlightedFirst(created);
		await userEvent.keyboard('{Enter}');
		await settle(created);
		expect(created.componentInstance.submits).toEqual([]);
	});

	it('should report arrow-key highlights as keyboard-driven when readOnly [cbx-424]', async () => {
		const created = await mount();
		await opened(created);
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(highlights).toContainEqual(expect.objectContaining({ value: 'a', reason: 'keyboard' }));
		});
	});

	it('should not commit a value with Enter on a highlighted item when readOnly [cbx-425]', async () => {
		const created = await mount();
		await highlightedFirst(created);
		await userEvent.keyboard('{Enter}');
		await settle(created);
		expect(created.componentInstance.values).toEqual([]);
		expect(input().value).toBe('');
	});

	it('should handle readOnly state with chips [cbx-370]', async () => {
		const created = TestBed.createComponent(ReadOnlyChipsHost);
		fixture = created;
		await settle(created);
		expect(get('chip-a').getAttribute('aria-readonly')).toBe('true');
		expect(input().getAttribute('aria-readonly')).toBe('true');
		get('remove-a').dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await settle(created);
		expect(find('chip-a')).not.toBeNull();
	});

	it('applies the data-readonly style hook only when readOnly [cbx-679]', async () => {
		const created = await mount();
		const trigger = get('trigger');
		expect(trigger.getAttribute('data-readonly')).toBe('');
		created.componentInstance.readOnly.set(false);
		await settle(created);
		expect(trigger.hasAttribute('data-readonly')).toBe(false);
	});

	it('opens the popup when readOnly [cbx-680]', async () => {
		const created = await mount();
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
		expect(get('list').getAttribute('aria-readonly')).toBe('true');
	});

	it('should not toggle when readOnly=false (control) [cbx-683]', async () => {
		const created = await mount((host) => host.readOnly.set(false));
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
	});
});
