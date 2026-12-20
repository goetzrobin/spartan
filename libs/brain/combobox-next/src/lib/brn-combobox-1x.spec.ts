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
		<div
			brnCombobox
			[multiple]="multiple()"
			[defaultValue]="initial"
			(valueChange)="values.push($event)"
			(keydown)="escapes.push($event.defaultPrevented)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="angular" data-testid="angular" [disabled]="disabledFirst()">Angular</div>
					<div brnComboboxItem value="vue" data-testid="vue">Vue</div>
				</div>
			</div>
		</div>
		<button data-testid="after">after</button>
	`,
})
class OneXHost {
	public initial: unknown = null;
	public readonly multiple = signal(false);
	public readonly disabledFirst = signal(false);
	public readonly values: unknown[] = [];
	public readonly escapes: boolean[] = [];
}

describe('BrnCombobox, ported from the 1.x combobox tests', () => {
	let fixture: ComponentFixture<OneXHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: OneXHost) => void = () => undefined): Promise<OneXHost> {
		fixture = TestBed.createComponent(OneXHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function opened(): Promise<void> {
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
	}

	it('links the input to the listbox via aria-controls while expanded [old-cbx-6]', async () => {
		await mount();
		await opened();
		expect(input().getAttribute('aria-controls')).toBe(get('list').id);
	});

	it('omits aria-controls while collapsed [old-cbx-7]', async () => {
		await mount();
		expect(input().hasAttribute('aria-controls')).toBe(false);
	});

	it('exposes the active option via aria-activedescendant while expanded [old-cbx-8]', async () => {
		await mount();
		await opened();
		await press('{ArrowDown}');
		expect(input().getAttribute('aria-activedescendant')).toBe(get('angular').id);
	});

	it('updates aria-activedescendant as the highlight moves [old-cbx-9]', async () => {
		await mount();
		await opened();
		await press('{ArrowDown}{ArrowDown}');
		expect(input().getAttribute('aria-activedescendant')).toBe(get('vue').id);
	});

	it('omits aria-activedescendant while collapsed [old-cbx-10]', async () => {
		await mount();
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('selects the active item on Enter [old-cbx-11]', async () => {
		const host = await mount();
		await opened();
		await press('{ArrowDown}{Enter}');
		await until(fixture, () => {
			expect(host.values).toEqual(['angular']);
		});
	});

	it('removes the last selected chip on Backspace when the search is empty [old-cbx-12]', async () => {
		const host = await mount((setup) => {
			setup.multiple.set(true);
			setup.initial = ['angular', 'vue'];
		});
		input().focus();
		await press('{Backspace}');
		await until(fixture, () => {
			expect(host.values).toEqual([['angular']]);
		});
	});

	it('leaves Escape to outer handlers when there is nothing to clear [old-cbx-14]', async () => {
		const host = await mount();
		input().focus();
		await press('{Escape}');
		expect(host.escapes).toEqual([false]);
		expect(host.values).toEqual([]);
	});

	it('displays the label of a string value [old-cbx-15]', async () => {
		await mount((setup) => (setup.initial = 'angular'));
		expect(input().value).toBe('angular');
	});

	it('displays the label of a numeric value (including 0) [old-cbx-16]', async () => {
		await mount((setup) => (setup.initial = 0));
		expect(input().value).toBe('0');
	});

	it('displays the label of a boolean false value [old-cbx-17]', async () => {
		await mount((setup) => (setup.initial = false));
		expect(input().value).toBe('false');
	});

	it('does not display a label for null value [old-cbx-18]', async () => {
		await mount((setup) => (setup.initial = null));
		expect(input().value).toBe('');
	});

	it('does not display a label for undefined value [old-cbx-19]', async () => {
		await mount((setup) => (setup.initial = undefined));
		expect(input().value).toBe('');
	});

	it('closes without selecting on Tab [old-cbx-36]', async () => {
		const host = await mount();
		await opened();
		await press('{ArrowDown}');
		await userEvent.tab();
		await until(fixture, () => {
			expect(find('list')).toBeNull();
		});
		expect(host.values).toEqual([]);
	});

	it('does not commit a disabled active option on Enter [old-cbx-50]', async () => {
		const host = await mount((setup) => setup.disabledFirst.set(true));
		await opened();
		await press('{ArrowDown}');
		expect(input().getAttribute('aria-activedescendant')).toBe(get('angular').id);
		await press('{Enter}');
		expect(host.values).toEqual([]);
	});

	it('does not toggle a disabled active option on Enter when multiple [old-cbx-51]', async () => {
		const host = await mount((setup) => {
			setup.multiple.set(true);
			setup.disabledFirst.set(true);
		});
		await opened();
		await press('{ArrowDown}');
		expect(input().getAttribute('aria-activedescendant')).toBe(get('angular').id);
		await press('{Enter}');
		expect(host.values).toEqual([]);
	});
});
