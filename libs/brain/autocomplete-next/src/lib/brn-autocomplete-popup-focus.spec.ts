import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, settle, until, wait } from './brn-autocomplete-testing.test';

const AFTER_ANY_FOCUS_MS = 100;
const ITEMS = Array.from({ length: 30 }, (_, index) => `item ${index}`);

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="outside">outside</button>
		<div brnAutocomplete [open]="open()" [defaultOpen]="defaultOpen()" (touched)="touched = touched + 1">
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal aria-label="Fruits">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList style="height: 60px; overflow-y: auto">
					@for (item of items; track item) {
						<div brnAutocompleteItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
				<ul role="listbox" tabindex="0" aria-label="Own" data-testid="own-list"></ul>
				<button type="button" data-testid="own">own button</button>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly items = ITEMS;
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public touched = 0;
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete defaultOpen (touched)="touched = touched + 1">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList><div brnAutocompleteItem value="One" data-testid="item">One</div></div>
				<button type="button" data-testid="own">own button</button>
			</div>
		</div>
	`,
})
class BesideHost {
	public touched = 0;
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete inline>
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompleteList><div brnAutocompleteItem value="One" data-testid="item">One</div></div>
		</div>
	`,
})
class InlineHost {}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete (touched)="touched = touched + 1">
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal aria-label="Fruits">
				@if (shown() === 'first') {
					<input brnAutocompleteInput data-testid="first" />
				}
				@if (shown() === 'second') {
					<input brnAutocompleteInput data-testid="second" />
				}
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
				<button type="button" data-testid="own">own button</button>
			</div>
		</div>
		<button type="button" data-testid="after">after</button>
	`,
})
class ChangingInputHost {
	public readonly shown = signal<'none' | 'first' | 'second'>('none');
	public touched = 0;
}

describe('the focus in the popup, ComboboxPopup.tsx onFocus and ComboboxTrigger.tsx onBlur', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function focused(id: string): Promise<void> {
		await until(fixture, () => {
			expect(document.activeElement).toBe(get(id));
		});
		await wait(AFTER_ANY_FOCUS_MS);
		await settle(fixture);
		expect(document.activeElement).toBe(get(id));
	}

	async function inPopup(setup: (host: InPopupHost) => void = () => undefined): Promise<InPopupHost> {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	async function opened(): Promise<InPopupHost> {
		const host = await inPopup();
		await userEvent.click(get('trigger'));
		await focused('input');
		return host;
	}

	it('leaves the input and a list that scrolls with Tab', async () => {
		await opened();
		await userEvent.keyboard('{Tab}');
		await focused('own-list');
		await userEvent.keyboard('{Tab}');
		await focused('own');
	});

	it('hands the focus of an item on to the input, and leaves what the app put in the popup alone', async () => {
		await opened();
		get('item 1').focus();
		await focused('input');
		for (const id of ['own-list', 'own']) {
			get(id).focus();
			await focused(id);
		}
	});

	it('hands it on to an input beside the popup as well', async () => {
		fixture = TestBed.createComponent(BesideHost);
		await settle(fixture);
		for (const id of ['popup', 'item']) {
			get(id).focus();
			await focused('input');
		}
		get('own').focus();
		await focused('own');
	});

	it('is touched when the focus goes from an input beside the popup into the popup, ComboboxInput.tsx onBlur', async () => {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		await settle(created);
		get('input').focus();
		await settle(created);
		expect(created.componentInstance.touched).toBe(0);
		get('own').focus();
		await focused('own');
		expect(created.componentInstance.touched).toBe(1);
	});

	it('leaves the focus on an item of an inline list, which has no popup', async () => {
		fixture = TestBed.createComponent(InlineHost);
		await settle(fixture);
		get('item').focus();
		await focused('item');
	});

	it('focuses the input when the popup is open from the start', async () => {
		await inPopup((host) => {
			host.defaultOpen.set(true);
		});
		await focused('input');
	});

	it('focuses the input when the app opens the popup', async () => {
		const host = await inPopup((created) => {
			created.open.set(false);
		});
		host.open.set(true);
		await focused('input');
	});

	it('is not touched while the focus goes between the trigger and the popup, and is when it leaves', async () => {
		const host = await opened();
		await userEvent.keyboard('{Escape}');
		await focused('trigger');
		await userEvent.keyboard('{Enter}');
		await focused('input');
		expect(host.touched).toBe(0);
		await userEvent.click(get('outside'));
		await wait(AFTER_ANY_FOCUS_MS);
		await settle(fixture);
		expect(host.touched).toBe(1);
	});

	async function changing(shown: 'none' | 'second'): Promise<ChangingInputHost> {
		const created = TestBed.createComponent(ChangingInputHost);
		fixture = created;
		created.componentInstance.shown.set(shown);
		await settle(created);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		});
		await wait(AFTER_ANY_FOCUS_MS);
		await settle(created);
		return created.componentInstance;
	}

	it('is not touched when the popup opens before its input is there', async () => {
		const host = await changing('none');
		get('own').focus();
		await focused('own');
		expect(host.touched).toBe(0);
		get('after').focus();
		await focused('after');
		expect(host.touched).toBe(1);
	});

	it('is not touched inside the popup after another input took its place, created before the old one is gone', async () => {
		const host = await changing('second');
		await focused('second');
		get('trigger').focus();
		await settle(fixture);
		host.shown.set('first');
		await settle(fixture);
		expect(host.touched).toBe(0);
		get('first').focus();
		await focused('first');
		get('own').focus();
		await focused('own');
		expect(host.touched).toBe(0);
	});
});
