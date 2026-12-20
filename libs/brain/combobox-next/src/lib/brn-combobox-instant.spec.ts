import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

const EXIT_STYLE = `
	@keyframes combobox-instant-exit { to { opacity: 0; } }
	.combobox-instant-exit[data-ending-style] { animation: combobox-instant-exit 10s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside" (click)="open.set(true)">Open externally</button>
		<div brnCombobox [open]="open()" (openChange)="open.set($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" [class.combobox-instant-exit]="animated()">
				<div brnComboboxList>
					<div brnComboboxItem value="Apple">Apple</div>
					<div brnComboboxItem value="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class InstantHost {
	public readonly open = signal(false);
	public readonly animated = signal(false);
}

describe('BrnComboboxPopup data-instant', () => {
	let fixture: ComponentFixture<InstantHost>;
	let style: HTMLStyleElement | null = null;

	afterEach(() => {
		fixture.destroy();
		style?.remove();
		style = null;
	});

	async function mount(animated = false): Promise<InstantHost> {
		if (animated) {
			style = document.createElement('style');
			style.textContent = EXIT_STYLE;
			document.head.append(style);
		}
		fixture = TestBed.createComponent(InstantHost);
		fixture.componentInstance.animated.set(animated);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	function instants(): { readonly seen: (string | null)[]; stop(): void } {
		const popup = get('popup');
		const seen: (string | null)[] = [];
		const observer = new MutationObserver(() => {
			if (popup.hasAttribute('data-ending-style') || !popup.hasAttribute('data-open')) {
				seen.push(popup.getAttribute('data-instant'));
			}
		});
		observer.observe(popup, { attributes: true });
		return { seen, stop: () => observer.disconnect() };
	}

	async function openedWithKeyboard(): Promise<void> {
		get('trigger').focus();
		await press('{Enter}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});
	}

	async function ending(): Promise<void> {
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
	}

	it('is "dismiss" when Escape closes the popup [cbx-255]', async () => {
		await mount();
		await userEvent.click(input());
		await settle(fixture);
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
		const record = instants();
		await press('{Escape}');
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});
		record.stop();
		expect(record.seen[0]).toBe('dismiss');
	});

	it('stays "dismiss" on the popup while the exit animation runs [cbx-256]', async () => {
		await mount(true);
		await userEvent.click(input());
		await settle(fixture);
		await press('{Escape}');
		await ending();
		expect(get('popup').getAttribute('data-instant')).toBe('dismiss');
	});

	it('is "click" on the popup and the positioner when a keyboard press on the trigger opens the popup [cbx-257]', async () => {
		await mount();
		await openedWithKeyboard();
		expect(get('popup').getAttribute('data-instant')).toBe('click');
		expect(get('popup').parentElement?.getAttribute('data-instant')).toBe('click');
	});

	it('is absent when a mouse press on an item closes the popup [cbx-261]', async () => {
		await mount();
		await userEvent.click(input());
		await settle(fixture);
		const record = instants();
		await userEvent.click(get('popup').querySelector('[role="option"]') ?? get('popup'));
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});
		record.stop();
		expect(input().value).toBe('Apple');
		expect(record.seen).not.toHaveLength(0);
		expect(record.seen[0]).toBeNull();
	});

	it('is removed when a controlled `open` reopens the popup after a dismissal [cbx-262]', async () => {
		await mount();
		await userEvent.click(input());
		await press('{Escape}');
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});
		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});

	it('stays "dismiss" when the parent accepts an Escape close [cbx-263]', async () => {
		await mount(true);
		await openedWithKeyboard();
		await press('{Escape}');
		await ending();
		expect(get('popup').getAttribute('data-instant')).toBe('dismiss');
	});

	it('is removed when the prop closes a popup that a keyboard press opened [cbx-264]', async () => {
		const host = await mount(true);
		await openedWithKeyboard();
		expect(get('popup').getAttribute('data-instant')).toBe('click');
		host.open.set(false);
		await ending();
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});

	it('is removed when the prop reopens the popup during a dismissal [cbx-265]', async () => {
		const host = await mount(true);
		await openedWithKeyboard();
		await press('{Escape}');
		await ending();
		host.open.set(true);
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});
});
