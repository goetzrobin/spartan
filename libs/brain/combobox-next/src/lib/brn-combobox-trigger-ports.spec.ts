import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField [disabled]="fieldDisabled()">
			<div
				brnCombobox
				[disabled]="rootDisabled()"
				(openChange)="openChanges.push($event)"
				(openChangeDetails)="details.push($event)"
			>
				@if (withInput()) {
					<input brnComboboxInput data-testid="input" />
				}
				<button brnComboboxTrigger data-testid="trigger" [disabled]="triggerDisabled()">Open</button>
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList data-testid="list">
						<div brnComboboxItem value="a">a</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class TriggerHost {
	public readonly fieldDisabled = signal(false);
	public readonly rootDisabled = signal(false);
	public readonly triggerDisabled = signal(false);
	public readonly withInput = signal(true);
	public readonly openChanges: boolean[] = [];
	public readonly details: BrnPopoverChangeDetails[] = [];
}

interface Mount {
	readonly fieldDisabled?: boolean;
	readonly rootDisabled?: boolean;
	readonly triggerDisabled?: boolean;
	readonly withInput?: boolean;
}

describe('ComboboxTrigger.test.tsx on the rewrite', () => {
	let fixture: ComponentFixture<TriggerHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: Mount = {}): Promise<TriggerHost> {
		fixture = TestBed.createComponent(TriggerHost);
		const host = fixture.componentInstance;
		host.fieldDisabled.set(options.fieldDisabled ?? false);
		host.rootDisabled.set(options.rootDisabled ?? false);
		host.triggerDisabled.set(options.triggerDisabled ?? false);
		host.withInput.set(options.withInput ?? true);
		await settle(fixture);
		return host;
	}

	it('sets tabIndex to -1 when not used as the main anchor [cbx-669]', async () => {
		await mount();
		expect(get('trigger').getAttribute('tabindex')).toBe('-1');
		await userEvent.click(input());
		await settle(fixture);
		expect(get('trigger').getAttribute('tabindex')).toBe('-1');
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('trigger').getAttribute('tabindex')).toBe('-1');
	});

	it('should render aria-disabled attribute when disabled [cbx-670]', async () => {
		await mount({ triggerDisabled: true, withInput: false });
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
	});

	it('should inherit disabled state from ComboboxRoot [cbx-671]', async () => {
		await mount({ rootDisabled: true, withInput: false });
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
	});

	it('should inherit disabled state from Field.Root [cbx-672]', async () => {
		await mount({ fieldDisabled: true, withInput: false });
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
	});

	it('should not open popup when disabled [cbx-673]', async () => {
		await mount({ triggerDisabled: true, withInput: false });
		await userEvent.click(get('trigger'), { force: true });
		await settle(fixture);
		expect(find('list')).toBeNull();
	});

	it('should prioritize local disabled over root disabled [cbx-675]', async () => {
		await mount({ rootDisabled: false, triggerDisabled: true, withInput: false });
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
	});

	it('should toggle popup when enabled [cbx-684]', async () => {
		await mount();
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(shownOnPage(find('list'))).toBe(false);
		});
	});

	it('should call onOpenChange when toggling [cbx-686]', async () => {
		const host = await mount();
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(host.openChanges).toHaveLength(1);
		});
		expect(host.openChanges[0]).toBe(true);
	});

	it('fires with reason trigger-press when Trigger is clicked [cbx-689]', async () => {
		const host = await mount({ withInput: false });
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(host.details).toHaveLength(1);
		});
		expect(host.details.at(-1)?.open).toBe(true);
		expect(host.details.at(-1)?.reason).toBe('trigger-press');
	});
});
