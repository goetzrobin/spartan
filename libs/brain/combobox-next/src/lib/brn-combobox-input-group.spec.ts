import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField [disabled]="fieldDisabled()">
			<div brnCombobox multiple [defaultValue]="['a']" [readOnly]="readOnly()" [openOnInputClick]="openOnInputClick()">
				<div brnComboboxInputGroup data-testid="group" style="padding: 10px">
					<div brnComboboxChips>
						<div brnComboboxChip data-testid="chip">a</div>
						<input brnComboboxInput data-testid="input" />
					</div>
				</div>
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupChipsHost {
	public readonly fieldDisabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly openOnInputClick = signal(true);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div tabindex="0">
			<div brnCombobox>
				<div brnComboboxInputGroup data-testid="group">
					<span data-testid="icon">icon</span>
					<input brnComboboxInput data-testid="input" />
				</div>
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupIconHost {}

describe('BrnComboboxInputGroup', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount<T>(host: new (...args: never[]) => T, setup: (host: T) => void = () => undefined) {
		const created = TestBed.createComponent(host);
		fixture = created;
		setup(created.componentInstance);
		await settle(fixture);
	}

	function mouseDown(element: HTMLElement): void {
		element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
		fixture.detectChanges();
	}

	it('focuses the input and opens when clicking input-group padding around chips [cbx-85]', async () => {
		await mount(GroupChipsHost);
		mouseDown(get('group'));
		expect(document.activeElement).toBe(input());
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
	});

	it('focuses the input and opens when pressing a non-interactive child inside a tabbable ancestor [cbx-848]', async () => {
		await mount(GroupIconHost);
		expect(document.activeElement).not.toBe(input());
		await userEvent.click(get('icon'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(input());
			expect(find('popup')).not.toBeNull();
		});
	});

	it('focuses the input without opening when openOnInputClick is false [cbx-88]', async () => {
		await mount(GroupChipsHost, (host) => host.openOnInputClick.set(false));
		mouseDown(get('group'));
		await settle(fixture);
		expect(document.activeElement).toBe(input());
		expect(find('popup')).toBeNull();
	});

	it('does not focus or open when disabled by Field.Root [cbx-89]', async () => {
		await mount(GroupChipsHost, (host) => host.fieldDisabled.set(true));
		mouseDown(get('group'));
		await settle(fixture);
		expect(document.activeElement).not.toBe(input());
		expect(find('popup')).toBeNull();
	});

	it('focuses the input and opens when readOnly [cbx-90]', async () => {
		await mount(GroupChipsHost, (host) => host.readOnly.set(true));
		mouseDown(get('group'));
		expect(document.activeElement).toBe(input());
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
	});

	it('has role prop [cbx-91]', async () => {
		await mount(GroupIconHost);
		expect(get('group').getAttribute('role')).toBe('group');
	});
});
