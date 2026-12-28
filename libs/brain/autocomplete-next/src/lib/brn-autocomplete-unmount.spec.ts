import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocomplete, BrnAutocompleteImports } from '../index';
import { input, listbox, option, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnAutocomplete
			openOnInputClick
			[open]="open()"
			(openChangeDetails)="changing($event)"
			(openChange)="open.set($event)"
			(openChangeComplete)="complete($event)"
		>
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="apple">Apple</div>
				</div>
			</div>
		</div>
	`,
})
class UnmountHost {
	public readonly autocomplete = viewChild.required(BrnAutocomplete);
	public readonly open = signal(false);
	public readonly holds = signal(false);
	public readonly cancels = signal(false);
	public readonly reopensOnComplete = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];
	public readonly completed: boolean[] = [];

	public changing(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (details.open) return;
		if (this.holds()) details.preventUnmountOnClose();
		if (this.cancels()) details.cancel();
	}

	public complete(open: boolean): void {
		this.completed.push(open);
		if (open || !this.reopensOnComplete()) return;
		this.reopensOnComplete.set(false);
		this.open.set(true);
	}
}

describe('BrnAutocomplete manual unmount lifecycle', () => {
	let fixture: ComponentFixture<UnmountHost>;

	async function create(setup: (host: UnmountHost) => void = () => undefined): Promise<UnmountHost> {
		fixture = TestBed.createComponent(UnmountHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	function opened(host: UnmountHost): void {
		host.open.set(true);
	}

	function openedAndHeld(host: UnmountHost): void {
		host.open.set(true);
		host.holds.set(true);
	}

	function closesOf(host: UnmountHost): number {
		return host.completed.filter((open) => !open).length;
	}

	async function untilUnmounted(): Promise<void> {
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	}

	async function pressed(): Promise<void> {
		await userEvent.click(option('Apple'));
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('automatically unmounts with an actions ref and completes closing once [ac-5]', async () => {
		const host = await create();
		expect(host.completed).toEqual([]);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await untilUnmounted();
		expect(closesOf(host)).toBe(1);

		host.autocomplete().api.unmount();
		await settle(fixture);
		expect(closesOf(host)).toBe(1);
	});

	it('keeps the popup mounted until the unmount action completes closing [ac-6]', async () => {
		const host = await create(openedAndHeld);
		await pressed();
		expect(listbox()).not.toBeNull();
		expect(host.completed).not.toContain(false);

		host.autocomplete().api.unmount();
		await settle(fixture);
		expect(listbox()).toBeNull();
		expect(closesOf(host)).toBe(1);

		host.open.set(true);
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		host.open.set(false);
		await untilUnmounted();
		expect(closesOf(host)).toBe(2);
	});

	it('clears the opt-out when a controlled reopen interrupts a pending unmount [ac-7]', async () => {
		const host = await create(openedAndHeld);
		await pressed();
		expect(listbox()).not.toBeNull();
		expect(host.completed).not.toContain(false);

		host.open.set(true);
		await settle(fixture);
		host.open.set(false);
		await untilUnmounted();
		expect(closesOf(host)).toBe(1);
	});

	it('ignores an opt-out on a canceled close [ac-8]', async () => {
		const host = await create((component) => {
			openedAndHeld(component);
			component.cancels.set(true);
		});
		await pressed();
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(listbox()).not.toBeNull();

		host.cancels.set(false);
		host.holds.set(false);
		await pressed();
		await untilUnmounted();
	});

	it('closes through the `close` action so `onOpenChange` can opt out [ac-10]', async () => {
		const host = await create(openedAndHeld);
		host.autocomplete().api.close();
		await settle(fixture);
		expect(host.changes.map((change) => change.reason)).toEqual(['imperative-action']);
		expect(input().getAttribute('aria-expanded')).toBe('false');
		expect(listbox()).not.toBeNull();

		host.autocomplete().api.unmount();
		await settle(fixture);
		expect(listbox()).toBeNull();
	});

	it('ignores `unmount` while the popup is open [ac-11]', async () => {
		const host = await create(opened);
		const popup = listbox();
		expect(popup).not.toBeNull();

		host.autocomplete().api.unmount();
		await settle(fixture);

		expect(listbox()).toBe(popup);
		expect(host.completed).not.toContain(false);
		expect(input().getAttribute('aria-expanded')).toBe('true');
	});

	it('unmounts when `close` and `unmount` are called in one batch [ac-12]', async () => {
		const host = await create(openedAndHeld);
		host.autocomplete().api.close();
		host.autocomplete().api.unmount();
		await settle(fixture);

		expect(listbox()).toBeNull();
		expect(closesOf(host)).toBe(1);
	});

	it('still unmounts on a later close after `unmount` was called while open [ac-13]', async () => {
		const host = await create(opened);
		host.autocomplete().api.unmount();
		await settle(fixture);
		expect(listbox()).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await untilUnmounted();
		expect(host.completed.at(-1)).toBe(false);
	});

	it('still unmounts on a later close after `unmount` and a reopen in one batch [ac-14]', async () => {
		const host = await create((component) => {
			openedAndHeld(component);
			component.reopensOnComplete.set(true);
		});
		host.autocomplete().api.close();
		await settle(fixture);
		expect(listbox()).not.toBeNull();

		host.autocomplete().api.unmount();
		await settle(fixture);
		expect(listbox()).not.toBeNull();
		expect(closesOf(host)).toBe(1);

		host.holds.set(false);
		await pressed();
		await untilUnmounted();
		expect(closesOf(host)).toBe(2);
	});

	it('does not call `onOpenChange` when the `close` action is called while closed [ac-15]', async () => {
		const host = await create();
		host.autocomplete().api.close();
		await settle(fixture);

		expect(host.changes).toEqual([]);
		expect(input().getAttribute('aria-expanded')).toBe('false');
	});

	it('completes closing once when `unmount` is called twice in one batch [ac-16]', async () => {
		const host = await create(openedAndHeld);
		await pressed();
		expect(listbox()).not.toBeNull();

		host.autocomplete().api.unmount();
		host.autocomplete().api.unmount();
		await settle(fixture);
		expect(listbox()).toBeNull();
		expect(closesOf(host)).toBe(1);
	});
});
