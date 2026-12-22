import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, input, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [inline]="inline()" [open]="open()" (openChangeDetails)="changed($event)">
			<input brnAutocompleteInput data-testid="input" />
			<button brnAutocompleteTrigger type="button" data-testid="trigger">open</button>
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="apple">apple</div>
					<div brnAutocompleteItem value="banana">banana</div>
				</div>
			</div>
		</div>
	`,
})
class SuspendedHost {
	public readonly inline = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly follows = signal(true);
	public readonly openChanges: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.openChanges.push(details);
		if (this.open() !== undefined && this.follows()) this.open.set(details.open);
	}
}

describe('BrnAutocomplete popup while the list is inline', () => {
	let fixture: ComponentFixture<SuspendedHost>;

	async function create(setup: (host: SuspendedHost) => void = () => undefined): Promise<SuspendedHost> {
		fixture = TestBed.createComponent(SuspendedHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function expectUsable(): Promise<void> {
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
		await userEvent.hover(option('banana'));
		await until(fixture, () => {
			expect(option('banana')).toHaveAttribute('data-highlighted');
		});
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('refuses a controlled open, and opens for it once the list is no longer inline', async () => {
		const host = await create((component) => {
			component.inline.set(true);
			component.open.set(true);
		});
		expect(find('popup')).toBeNull();
		expect(host.openChanges).toEqual([]);

		host.inline.set(false);
		await expectUsable();
	});

	it('opens again when its parent kept it open through the inline time', async () => {
		const host = await create((component) => {
			component.follows.set(false);
			component.open.set(true);
		});
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});

		host.inline.set(true);
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});

		host.inline.set(false);
		await expectUsable();
	});

	it('stays closed after the inline time when nobody asks for it, and opens from the trigger', async () => {
		const host = await create();
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
		host.inline.set(true);
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});
		host.inline.set(false);
		await settle(fixture);
		expect(find('popup')).toBeNull();

		await userEvent.click(get('trigger'));
		await expectUsable();
	});

	it('focuses the input for a press on the trigger, and opens nothing', async () => {
		const host = await create((component) => {
			component.inline.set(true);
		});
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(document.activeElement).toBe(input());
		expect(host.openChanges).toEqual([]);
		expect(find('popup')).toBeNull();
	});
});
