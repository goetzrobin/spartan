import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultOpen]="defaultOpen()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
	`,
})
class SignalDefaultOpenHost {
	public readonly defaultOpen = signal(true);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultOpen]="true" [open]="open()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
	`,
})
class LiteralDefaultOpenHost {
	public readonly open = signal<boolean | undefined>(undefined);
}

describe('BrnCombobox defaultOpen', () => {
	let fixture: ComponentFixture<unknown>;

	async function literal(open: boolean | undefined): Promise<void> {
		const host = TestBed.createComponent(LiteralDefaultOpenHost);
		fixture = host;
		host.componentInstance.open.set(open);
		await settle(host);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('opens initially with a literal binding', async () => {
		fixture = TestBed.createComponent(LiteralDefaultOpenHost);
		await settle(fixture);
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
	});

	it('opens initially when the binding reads a signal that starts true', async () => {
		fixture = TestBed.createComponent(SignalDefaultOpenHost);
		await settle(fixture);
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
	});

	it('opens initially when the signal is set to true before the first change detection', async () => {
		const host = TestBed.createComponent(SignalDefaultOpenHost);
		fixture = host;
		host.componentInstance.defaultOpen.set(false);
		host.componentInstance.defaultOpen.set(true);
		await settle(host);
		await until(host, () => {
			expect(find('popup')).not.toBeNull();
		});
	});

	it('opens initially and remains uncontrolled [cbx-752]', async () => {
		await literal(undefined);
		expect(find('popup')).not.toBeNull();
		input().focus();
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});
	});

	it('is ignored when `open={false}` is passed [cbx-753]', async () => {
		await literal(false);
		expect(find('popup')).toBeNull();
	});

	it('is ignored when `open={true}` is passed, so Escape cannot close [cbx-754]', async () => {
		await literal(true);
		expect(find('popup')).not.toBeNull();
		input().focus();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('popup')).not.toBeNull();
	});
});
