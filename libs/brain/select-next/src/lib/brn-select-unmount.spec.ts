import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelect, BrnSelectImports } from '../index';
import { find, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			itemsMounted="on-open"
			[alignItemWithTrigger]="false"
			[open]="open()"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="complete($event)"
		>
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="apple" data-testid="option">Apple</div>
			</div>
		</div>
	`,
})
class UnmountHost {
	public readonly select = viewChild.required(BrnSelect);
	public readonly open = signal(false);
	public readonly optsOut = signal(false);
	public readonly cancels = signal(false);
	public readonly reopens = signal(false);
	public readonly reasons: string[] = [];
	public readonly completed: boolean[] = [];

	protected details(details: BrnPopoverChangeDetails): void {
		this.reasons.push(details.reason);
		if (!details.open && this.optsOut()) details.preventUnmountOnClose();
		if (!details.open && this.cancels()) details.cancel();
		else this.open.set(details.open);
	}

	protected complete(open: boolean): void {
		this.completed.push(open);
		if (open || !this.reopens()) return;
		this.reopens.set(false);
		this.open.set(true);
	}
}

type Fixture = ComponentFixture<UnmountHost>;

const closes = ({ componentInstance }: Fixture) => componentInstance.completed.filter((open) => !open).length;
const actions = ({ componentInstance }: Fixture) => componentInstance.select().api;

async function opened(setup: (host: UnmountHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(UnmountHost);
	fixture.componentInstance.open.set(true);
	setup(fixture.componentInstance);
	await until(fixture, () => expect(fixture.componentInstance.completed).toEqual([true]));
	return fixture;
}

async function gone(fixture: Fixture): Promise<void> {
	await until(fixture, () => expect(find('popup')).toBeNull());
}

async function stays(fixture: Fixture): Promise<void> {
	await wait(100);
	await settle(fixture);
	expect(find('popup')).not.toBeNull();
}

describe('SelectRoot.test.tsx › unmounting by action on the rewrite', () => {
	it('automatically unmounts with an actions ref and completes closing once [sel-172]', async () => {
		const fixture = TestBed.createComponent(UnmountHost);
		await settle(fixture);
		expect(fixture.componentInstance.completed).toEqual([]);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(fixture.componentInstance.completed).toEqual([true]));
		await userEvent.keyboard('{Escape}');
		await gone(fixture);
		expect(closes(fixture)).toBe(1);

		actions(fixture).unmount();
		await settle(fixture);
		expect(closes(fixture)).toBe(1);
	});

	it('keeps the popup mounted until the unmount action completes closing [sel-173]', async () => {
		const fixture = await opened((host) => host.optsOut.set(true));
		await userEvent.click(get('option'));
		await stays(fixture);
		expect(closes(fixture)).toBe(0);

		actions(fixture).unmount();
		await gone(fixture);
		expect(closes(fixture)).toBe(1);

		fixture.componentInstance.open.set(true);
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		fixture.componentInstance.open.set(false);
		await gone(fixture);
		expect(closes(fixture)).toBe(2);
	});

	it('clears the opt-out when a controlled reopen interrupts a pending unmount [sel-174]', async () => {
		const fixture = await opened((host) => host.optsOut.set(true));
		await userEvent.click(get('option'));
		await stays(fixture);
		expect(closes(fixture)).toBe(0);

		fixture.componentInstance.open.set(true);
		await settle(fixture);
		fixture.componentInstance.open.set(false);
		await gone(fixture);
		expect(closes(fixture)).toBe(1);
	});

	it('ignores an opt-out on a canceled close [sel-175]', async () => {
		const fixture = await opened((host) => {
			host.optsOut.set(true);
			host.cancels.set(true);
		});
		await userEvent.click(get('option'));
		await stays(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');

		fixture.componentInstance.optsOut.set(false);
		fixture.componentInstance.cancels.set(false);
		await userEvent.click(get('option'));
		await gone(fixture);
	});

	it('closes through the `close` action so `openChangeDetails` can opt out [sel-177]', async () => {
		const fixture = await opened((host) => host.optsOut.set(true));
		actions(fixture).close();
		await stays(fixture);
		expect(fixture.componentInstance.reasons).toEqual(['imperative-action']);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');

		actions(fixture).unmount();
		await gone(fixture);
	});

	it('ignores `unmount` while the popup is open [sel-178]', async () => {
		const fixture = await opened();
		const popup = get('popup');
		actions(fixture).unmount();
		await stays(fixture);

		expect(get('popup')).toBe(popup);
		expect(closes(fixture)).toBe(0);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('still unmounts on a later close after `unmount` was called while open [sel-180]', async () => {
		const fixture = await opened();
		actions(fixture).unmount();
		await stays(fixture);

		await userEvent.keyboard('{Escape}');
		await gone(fixture);
		expect(fixture.componentInstance.completed.at(-1)).toBe(false);
	});

	it('still unmounts on a later close after `unmount` and a reopen in one batch [sel-181]', async () => {
		const fixture = await opened((host) => {
			host.optsOut.set(true);
			host.reopens.set(true);
		});
		actions(fixture).close();
		await stays(fixture);
		actions(fixture).unmount();
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('true'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		expect(closes(fixture)).toBe(1);

		fixture.componentInstance.optsOut.set(false);
		await wait(50);
		await userEvent.click(get('option'));
		await gone(fixture);
		expect(closes(fixture)).toBe(2);
	});

	it('completes closing once when `unmount` is called twice in one batch [sel-182]', async () => {
		const fixture = await opened((host) => host.optsOut.set(true));
		await userEvent.click(get('option'));
		await stays(fixture);

		actions(fixture).unmount();
		actions(fixture).unmount();
		await gone(fixture);
		expect(closes(fixture)).toBe(1);
	});

	it('unmounts when `close` and `unmount` are called in one batch [sel-179]', async () => {
		const fixture = await opened((host) => host.optsOut.set(true));
		actions(fixture).close();
		actions(fixture).unmount();
		await gone(fixture);

		expect(closes(fixture)).toBe(1);
	});
});
