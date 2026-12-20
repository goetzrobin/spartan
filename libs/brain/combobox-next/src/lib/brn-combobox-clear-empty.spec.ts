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
		<div
			brnCombobox
			[defaultValue]="defaultValue()"
			[defaultInputValue]="defaultInputValue()"
			[defaultOpen]="defaultOpen()"
			[disabled]="disabled()"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxClear data-testid="clear">clear</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxEmpty data-testid="empty">No results</div>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ClearEmptyHost {
	public readonly items = signal<readonly string[]>(['a']);
	public readonly defaultValue = signal<string | null>(null);
	public readonly defaultInputValue = signal<string | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly disabled = signal(false);
}

async function rendered(setup: (host: ClearEmptyHost) => void): Promise<ComponentFixture<ClearEmptyHost>> {
	const fixture = TestBed.createComponent(ClearEmptyHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function shown(element: HTMLElement | null): boolean {
	return element !== null && element.checkVisibility();
}

describe('BrnComboboxClear', () => {
	let fixture: ComponentFixture<ClearEmptyHost> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('renders in single mode when a value is selected [cbx-52]', async () => {
		fixture = await rendered((host) => host.defaultValue.set('a'));
		expect(shown(get('clear'))).toBe(true);
	});

	it('does not render without a value by default [cbx-53]', async () => {
		fixture = await rendered(() => undefined);
		expect(shown(get('clear'))).toBe(false);
	});

	it('click clears selected value and focuses input [cbx-56]', async () => {
		fixture = await rendered((host) => host.defaultValue.set('a'));
		await userEvent.click(get('clear'));
		await settle(fixture);
		expect(shown(get('clear'))).toBe(false);
		expect(document.activeElement).toBe(input());
	});

	it('is disabled when root disabled and does nothing on click [cbx-60]', async () => {
		fixture = await rendered((host) => {
			host.defaultValue.set('a');
			host.disabled.set(true);
		});
		const clear = get('clear');
		expect(clear.hasAttribute('disabled')).toBe(true);
		clear.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await settle(fixture);
		expect(shown(get('clear'))).toBe(true);
	});
});

describe('BrnComboboxEmpty', () => {
	let fixture: ComponentFixture<ClearEmptyHost> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('renders when there are no filtered items [cbx-67]', async () => {
		fixture = await rendered((host) => {
			host.items.set([]);
			host.defaultOpen.set(true);
		});
		expect(get('empty').textContent).toContain('No results');
		expect(shown(get('empty'))).toBe(true);
		expect(get('empty').getAttribute('role')).toBe('status');
	});

	it('does not render when there are items [cbx-68]', async () => {
		fixture = await rendered((host) => {
			host.items.set(['a']);
			host.defaultOpen.set(true);
		});
		expect(get('empty').textContent).not.toContain('No results');
	});

	it('renders when the search query matches no items [cbx-69]', async () => {
		fixture = await rendered((host) => {
			host.items.set(['a', 'b', 'c']);
			host.defaultInputValue.set('d');
			host.defaultOpen.set(true);
		});
		expect(shown(get('empty'))).toBe(true);
	});

	it('does not render when the search query matches an item [cbx-70]', async () => {
		fixture = await rendered((host) => {
			host.items.set(['a', 'b', 'c']);
			host.defaultInputValue.set('a');
			host.defaultOpen.set(true);
		});
		expect(get('empty').textContent).not.toContain('No results');
	});
});
