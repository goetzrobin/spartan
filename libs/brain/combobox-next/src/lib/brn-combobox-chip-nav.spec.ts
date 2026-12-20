import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div
				brnCombobox
				multiple
				[defaultValue]="initial"
				[defaultOpen]="open"
				[disabled]="disabled()"
				[readOnly]="readOnly()"
				(valueChange)="changed($event)"
			>
				@if (inputFirst()) {
					<input brnComboboxInput data-testid="input" />
				}
				<div brnComboboxChips>
					@for (chip of chips().slice(0, limit()); track chip) {
						<div brnComboboxChip [attr.data-testid]="'chip-' + chip">{{ chip }}</div>
					}
					@if (!inputFirst()) {
						<input brnComboboxInput data-testid="input" />
					}
				</div>
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList>
						<div brnComboboxItem value="other">other</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ChipNavHost {
	public initial: string[] = [];
	public open = false;
	public readonly chips = signal<readonly string[]>([]);
	public readonly limit = signal(10);
	public readonly inputFirst = signal(true);
	public readonly dir = signal('ltr');
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly values: unknown[] = [];

	public changed(value: unknown): void {
		this.values.push(value);
		if (Array.isArray(value)) this.chips.set(value.map(String));
	}
}

interface Mount {
	readonly disabled?: boolean;
	readonly readOnly?: boolean;
	readonly inputFirst?: boolean;
	readonly limit?: number;
	readonly dir?: string;
	readonly open?: boolean;
}

describe('BrnComboboxChip keys', () => {
	let fixture: ComponentFixture<ChipNavHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(values: string[], options: Mount = {}): Promise<ChipNavHost> {
		fixture = TestBed.createComponent(ChipNavHost);
		const host = fixture.componentInstance;
		host.initial = values;
		host.open = options.open ?? false;
		host.chips.set(values);
		host.limit.set(options.limit ?? 10);
		host.inputFirst.set(options.inputFirst ?? true);
		host.dir.set(options.dir ?? 'ltr');
		host.disabled.set(options.disabled ?? false);
		host.readOnly.set(options.readOnly ?? false);
		await settle(fixture);
		return host;
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	function focused(id: string): void {
		expect(document.activeElement).toBe(get(id));
	}

	it('should prevent keyboard navigation when disabled [cbx-20]', async () => {
		await mount(['apple', 'banana'], { disabled: true });
		get('chip-apple').focus();
		await press('{ArrowRight}');
		focused('chip-apple');
	});

	it('should prevent deletion when disabled [cbx-21]', async () => {
		const host = await mount(['apple', 'banana'], { disabled: true });
		get('chip-apple').focus();
		await press('{Backspace}');
		expect(host.values).toEqual([]);
		expect(get('chip-apple')).not.toBeNull();
	});

	it('should prevent deletion when readOnly [cbx-25]', async () => {
		const host = await mount(['apple', 'banana'], { readOnly: true });
		get('chip-apple').focus();
		await press('{Backspace}');
		expect(host.values).toEqual([]);
		expect(get('chip-apple')).not.toBeNull();
	});

	it('should prevent navigation when readOnly and also prevent deletion [cbx-26]', async () => {
		await mount(['apple', 'banana'], { readOnly: true });
		get('chip-apple').focus();
		await press('{ArrowRight}');
		focused('chip-apple');
		await press('{Delete}');
		expect(get('chip-banana')).not.toBeNull();
	});

	it('closes the popup when a chip receives focus [cbx-29]', async () => {
		await mount(['apple', 'banana'], { open: true });
		expect(find('popup')).not.toBeNull();
		await userEvent.click(input());
		get('chip-apple').focus();
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')).toBeNull();
		});
	});

	it('should handle keyboard navigation when enabled [cbx-30]', async () => {
		await mount(['apple', 'banana', 'cherry']);
		get('chip-apple').focus();
		await press('{ArrowRight}');
		focused('chip-banana');
		await press('{ArrowRight}');
		focused('chip-cherry');
		await press('{ArrowRight}');
		focused('input');
		get('chip-apple').focus();
		await press('{ArrowLeft}');
		focused('input');
	});

	it('returns focus to the input for activation, vertical navigation, and text entry [cbx-31]', async () => {
		await mount(['apple']);
		get('chip-apple').focus();
		await press('{Enter}');
		focused('input');
		get('chip-apple').focus();
		await press(' ');
		focused('input');
		get('chip-apple').focus();
		await press('{ArrowDown}');
		focused('input');
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')).not.toBeNull();
		});
		await press('{Escape}');
		get('chip-apple').focus();
		await press('{ArrowUp}');
		focused('input');
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')).not.toBeNull();
		});
		await press('{Escape}');
		get('chip-apple').focus();
		await press('a');
		focused('input');
	});

	it('leaves focus on a chip for modified printable keys [cbx-33]', async () => {
		await mount(['apple']);
		get('chip-apple').focus();
		await press('{Control>}a{/Control}');
		focused('chip-apple');
		await press('{Meta>}a{/Meta}');
		focused('chip-apple');
		await press('{Alt>}a{/Alt}');
		focused('chip-apple');
	});

	it('handles Delete as a chip removal key [cbx-34]', async () => {
		const host = await mount(['apple', 'banana']);
		get('chip-apple').focus();
		await press('{Delete}');
		expect(host.values).toEqual([['banana']]);
	});

	it('focuses the next chip after removing a chip rendered from the value [cbx-35]', async () => {
		await mount(['apple', 'banana', 'cherry'], { inputFirst: false });
		get('chip-banana').focus();
		await press('{Delete}');
		focused('chip-cherry');
		expect(find('chip-banana')).toBeNull();
	});

	it('mirrors chip keyboard navigation in RTL mode [cbx-36]', async () => {
		await mount(['apple', 'banana'], { inputFirst: false, dir: 'rtl' });
		input().focus();
		input().setSelectionRange(0, 0);
		await press('{ArrowRight}');
		focused('chip-banana');
		await press('{ArrowRight}');
		focused('chip-apple');
		await press('{ArrowRight}');
		focused('input');
		get('chip-apple').focus();
		await press('{ArrowLeft}');
		focused('chip-banana');
		await press('{ArrowLeft}');
		focused('input');
	});

	it('should navigate through only rendered chips [cbx-37]', async () => {
		await mount(['apple', 'banana', 'cherry'], { inputFirst: false, limit: 2 });
		input().focus();
		input().setSelectionRange(0, 0);
		await press('{ArrowLeft}');
		focused('chip-banana');
		await press('{ArrowRight}');
		focused('input');
		get('chip-banana').focus();
		await press('{ArrowRight}');
		focused('input');
	});

	it('should handle deletion when enabled [cbx-38]', async () => {
		const host = await mount(['apple', 'banana']);
		get('chip-apple').focus();
		await press('{Backspace}');
		expect(host.values).toEqual([['banana']]);
	});
});
