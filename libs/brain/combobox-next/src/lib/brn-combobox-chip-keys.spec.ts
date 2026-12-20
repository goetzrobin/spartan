import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">outside</button>
		<div
			brnCombobox
			multiple
			[defaultValue]="initial"
			[disabled]="disabled()"
			[readOnly]="readOnly()"
			[openOnInputClick]="openOnInputClick()"
			(valueChange)="changed($event)"
		>
			<div brnComboboxChips data-testid="chips">
				@if (showChips()) {
					@for (chip of chips(); track chip) {
						<div brnComboboxChip [attr.data-testid]="'chip-' + chip">
							{{ chip }}
							<button brnComboboxChipRemove [attr.data-testid]="'remove-' + chip">×</button>
						</div>
					}
				}
				<input brnComboboxInput data-testid="input" [attr.type]="inputType()" />
			</div>
		</div>
	`,
})
class ChipKeysHost {
	public initial: string[] = [];
	public readonly chips = signal<readonly string[]>([]);
	public readonly showChips = signal(true);
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly openOnInputClick = signal(true);
	public readonly inputType = signal('text');
	public readonly values: unknown[] = [];

	public changed(value: unknown): void {
		this.values.push(value);
		if (Array.isArray(value)) this.chips.set(value.map(String));
	}
}

interface Mount {
	readonly disabled?: boolean;
	readonly readOnly?: boolean;
	readonly openOnInputClick?: boolean;
	readonly showChips?: boolean;
	readonly inputType?: string;
}

describe('BrnComboboxChip keyboard navigation', () => {
	let fixture: ComponentFixture<ChipKeysHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(values: string[], options: Mount = {}): Promise<ChipKeysHost> {
		fixture = TestBed.createComponent(ChipKeysHost);
		const host = fixture.componentInstance;
		host.initial = values;
		host.chips.set(values);
		host.disabled.set(options.disabled ?? false);
		host.readOnly.set(options.readOnly ?? false);
		host.openOnInputClick.set(options.openOnInputClick ?? true);
		host.showChips.set(options.showChips ?? true);
		host.inputType.set(options.inputType ?? 'text');
		await settle(fixture);
		return host;
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('should handle multiple selection with chips when disabled [cbx-110]', async () => {
		const host = await mount(['apple'], { disabled: true });
		expect(input().disabled).toBe(true);
		expect(get('chip-apple').getAttribute('aria-disabled')).toBe('true');
		expect(get('remove-apple').getAttribute('aria-disabled')).toBe('true');
		input().focus();
		await press('{Backspace}');
		expect(get('chip-apple')).not.toBeNull();
		expect(host.values).toEqual([]);
	});

	it('should handle multiple selection with chips when readOnly [cbx-111]', async () => {
		const host = await mount(['apple', 'banana'], { readOnly: true });
		expect(input().getAttribute('aria-readonly')).toBe('true');
		await userEvent.click(input());
		await press('{Backspace}');
		expect(host.values).toEqual([]);
		expect(get('chip-banana')).not.toBeNull();
	});

	it('clears the chip highlight when focus returns to the input [cbx-117]', async () => {
		await mount(['apple', 'banana', 'cherry']);
		input().focus();
		await press('{ArrowLeft}{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-banana'));
		input().focus();
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-cherry'));
	});

	it('removes the last chip after clicking from a chip back to the input [cbx-118]', async () => {
		const host = await mount(['apple', 'banana', 'cherry'], { openOnInputClick: false });
		await userEvent.click(input());
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-cherry'));
		await userEvent.click(input());
		expect(document.activeElement).toBe(input());
		await press('{Backspace}');
		expect(host.values).toEqual([['apple', 'banana']]);
	});

	it('removes the last chip after leaving a chip and tabbing back to the input [cbx-119]', async () => {
		const host = await mount(['apple', 'banana', 'cherry']);
		await userEvent.click(get('outside'));
		await userEvent.tab();
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-cherry'));
		await userEvent.click(get('outside'));
		expect(document.activeElement).toBe(get('outside'));
		await userEvent.tab();
		expect(document.activeElement).toBe(input());
		await press('{Backspace}');
		expect(host.values).toEqual([['apple', 'banana']]);
	});

	it('keeps focus on the input when navigating toward chips but none are rendered [cbx-120]', async () => {
		await mount(['apple'], { showChips: false });
		input().focus();
		input().setSelectionRange(0, 0);
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(input());
	});

	it('treats a null selectionStart as the beginning of a custom input [cbx-121]', async () => {
		await mount(['apple'], { inputType: 'number' });
		expect(input().selectionStart).toBe(null);
		input().focus();
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-apple'));
	});

	it('removes the last chip after tabbing from a chip back to the input [cbx-134]', async () => {
		const host = await mount(['apple', 'banana', 'cherry']);
		await userEvent.click(input());
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-cherry'));
		await userEvent.tab();
		expect(document.activeElement).toBe(input());
		await press('{Backspace}');
		expect(host.values).toEqual([['apple', 'banana']]);
	});

	it('focuses the last chip with ArrowLeft after tabbing from a chip back to the input [cbx-135]', async () => {
		await mount(['apple', 'banana', 'cherry']);
		await userEvent.click(input());
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-cherry'));
		await userEvent.tab();
		expect(document.activeElement).toBe(input());
		await press('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-cherry'));
	});
});
