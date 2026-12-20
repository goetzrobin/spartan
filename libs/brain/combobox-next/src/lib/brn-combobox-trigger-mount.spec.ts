import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { find, get, settle, shownOnPage } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [disabled]="disabled()" [readOnly]="readOnly()">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="apple">apple</div>
				</div>
			</div>
		</div>
	`,
})
class TriggerMountHost {
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
}

describe('BrnComboboxTrigger mounting the list while closed', () => {
	let fixture: ComponentFixture<TriggerMountHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(disabled: boolean, readOnly = false): Promise<void> {
		fixture = TestBed.createComponent(TriggerMountHost);
		fixture.componentInstance.disabled.set(disabled);
		fixture.componentInstance.readOnly.set(readOnly);
		await settle(fixture);
		expect(find('list')).toBeNull();
	}

	it('mounts the closed list when the trigger gets focus, so its items can register', async () => {
		await mount(false);
		get('trigger').focus();
		await settle(fixture);
		expect(find('list')).not.toBeNull();
		expect(shownOnPage(find('list'))).toBe(false);
		expect(get('input').getAttribute('aria-expanded')).toBe('false');
	});

	it('mounts the closed list on a mousedown on the trigger', async () => {
		await mount(false);
		get('trigger').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
		await settle(fixture);
		expect(find('list')).not.toBeNull();
		expect(shownOnPage(find('list'))).toBe(false);
	});

	it('does not mount the list for a disabled trigger', async () => {
		await mount(true);
		get('trigger').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
		get('trigger').dispatchEvent(new FocusEvent('focus'));
		await settle(fixture);
		expect(find('list')).toBeNull();
	});

	it('still mounts the closed list for a readOnly combobox, as only disabled is skipped upstream', async () => {
		await mount(false, true);
		get('trigger').focus();
		await settle(fixture);
		expect(find('list')).not.toBeNull();
		expect(shownOnPage(find('list'))).toBe(false);
		expect(get('input').getAttribute('aria-expanded')).toBe('false');
	});
});
