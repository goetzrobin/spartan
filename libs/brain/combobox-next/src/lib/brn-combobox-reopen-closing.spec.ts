import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnComboboxInputValueChangeDetails, BrnComboboxImports } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

const CLOSE_STYLE = `
	@keyframes combobox-close-test { to { opacity: 0; } }
	.combobox-close-test[data-ending-style] { animation: combobox-close-test 2s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="refetch" (click)="items.set([...items()])">refetch</button>
		<div
			brnCombobox
			[items]="items()"
			[multiple]="multiple()"
			[defaultValue]="initial()"
			(inputValueChangeDetails)="inputChanged($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" [class.combobox-close-test]="true">
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ClosingHost {
	public readonly items = signal<readonly string[]>(['apple', 'apricot', 'banana']);
	public readonly multiple = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly refreshOnInput = signal(false);
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];

	public inputChanged(details: BrnComboboxInputValueChangeDetails): void {
		this.inputChanges.push(details);
		if (this.refreshOnInput()) this.items.set([...this.items()]);
	}
}

interface Mount {
	readonly multiple?: boolean;
	readonly initial?: unknown;
	readonly refreshOnInput?: boolean;
}

describe('ComboboxRoot.test.tsx › reopening during the close animation on the rewrite', () => {
	let fixture: ComponentFixture<ClosingHost>;
	let style: HTMLStyleElement | null = null;

	afterEach(() => {
		fixture.destroy();
		style?.remove();
		style = null;
	});

	async function mount(options: Mount = {}): Promise<ClosingHost> {
		style = document.createElement('style');
		style.textContent = CLOSE_STYLE;
		document.head.append(style);
		fixture = TestBed.createComponent(ClosingHost);
		const host = fixture.componentInstance;
		host.multiple.set(options.multiple ?? false);
		host.initial.set(options.initial ?? (options.multiple ? [] : null));
		host.refreshOnInput.set(options.refreshOnInput ?? false);
		await settle(fixture);
		return host;
	}

	async function closing(): Promise<void> {
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
	}

	it('keeps the typed filter when items change afterwards (input outside popup) [cbx-447]', async () => {
		await mount();
		await userEvent.type(input(), 'app');
		await userEvent.keyboard('{Escape}');
		await closing();
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(input().value).toBe('app');
		await userEvent.click(get('refetch'));
		await settle(fixture);
		expect(input().value).toBe('app');
	});

	it('keeps filtering when typing reopens the popup (input outside popup) [cbx-448]', async () => {
		await mount({ initial: 'apple' });
		expect(input().value).toBe('apple');
		await userEvent.click(input());
		await userEvent.keyboard('{Backspace}');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(1);
		});
		await userEvent.keyboard('{Escape}');
		await closing();
		await userEvent.keyboard('e');
		await settle(fixture);
		expect(input().value).toBe('apple');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(1);
		});
	});

	it('does not re-emit a clear when closing again without typing (multiple, input outside popup) [cbx-449]', async () => {
		const host = await mount({ multiple: true });
		await userEvent.type(input(), 'app');
		await userEvent.keyboard('{Escape}');
		await closing();
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(input().value).toBe('');
		host.inputChanges.length = 0;
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(host.inputChanges).toEqual([]);
	});

	it('keeps a keystroke typed into an empty input when items refresh synchronously [cbx-450]', async () => {
		await mount({ initial: 'apple', refreshOnInput: true });
		expect(input().value).toBe('apple');
		await userEvent.click(input());
		await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}');
		expect(input().value).toBe('');
		await userEvent.keyboard('{Escape}');
		await closing();
		await userEvent.keyboard('a');
		await settle(fixture);
		expect(input().value).toBe('a');
	});

	it('shows every item when selection reopens the popup [cbx-455]', async () => {
		await mount();
		await userEvent.type(input(), 'ap');
		await userEvent.click(get('apple'));
		await closing();
		await userEvent.click(get('trigger'));
		expect(input().value).toBe('apple');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
		});
	});
});
