import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [value]="value()" [open]="true">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a">
						a
						<span brnComboboxItemIndicator [keepMounted]="keepMounted()" data-testid="indicator"></span>
					</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class IndicatorHost {
	public readonly value = signal('b');
	public readonly keepMounted = signal(false);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen defaultValue="apple" keepMounted>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="apple">
						apple
						<span brnComboboxItemIndicator keepMounted data-testid="apple-indicator"></span>
					</div>
					<div brnComboboxItem value="banana" data-testid="banana">banana</div>
				</div>
			</div>
		</div>
	`,
})
class KeptPortalHost {}

describe('BrnComboboxItemIndicator, ported from ComboboxItemIndicator.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function mount(keepMounted: boolean): Promise<ComponentFixture<IndicatorHost>> {
		const created = TestBed.createComponent(IndicatorHost);
		fixture = created;
		created.componentInstance.keepMounted.set(keepMounted);
		await settle(created);
		return created;
	}

	async function select(host: ComponentFixture<IndicatorHost>, value: string): Promise<void> {
		host.componentInstance.value.set(value);
		await settle(host);
	}

	it('updates a mounted indicator when its item becomes unselected [cbx-141]', async () => {
		const created = TestBed.createComponent(KeptPortalHost);
		fixture = created;
		await settle(created);
		expect(get('apple-indicator').hasAttribute('data-selected')).toBe(true);
		await userEvent.click(get('banana'));
		await until(created, () => {
			expect(get('apple-indicator').hasAttribute('data-selected')).toBe(false);
		});
	});

	it('mounts only while selected when keepMounted is false [cbx-142]', async () => {
		const host = await mount(false);
		expect(get('indicator').checkVisibility()).toBe(false);
		await select(host, 'a');
		const indicator = get('indicator');
		expect(indicator.checkVisibility()).toBe(true);
		expect(indicator.hasAttribute('data-selected')).toBe(true);
		expect(indicator.getAttribute('aria-hidden')).toBe('true');
		expect(indicator.hasAttribute('selected')).toBe(false);
		await select(host, 'b');
		expect(get('indicator').checkVisibility()).toBe(false);
		await select(host, 'a');
		expect(get('indicator').hasAttribute('data-selected')).toBe(true);
	});

	it('preserves the kept-mounted element across selection changes [cbx-143]', async () => {
		const host = await mount(true);
		const indicator = get('indicator');
		expect(indicator.hasAttribute('data-selected')).toBe(false);
		expect(indicator.hasAttribute('hidden')).toBe(false);
		await select(host, 'a');
		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-selected')).toBe(true);
		await select(host, 'b');
		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-selected')).toBe(false);
		expect(indicator.hasAttribute('data-ending-style')).toBe(false);
		expect(indicator.hasAttribute('hidden')).toBe(false);
		await select(host, 'a');
		expect(get('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-selected')).toBe(true);
	});
});
