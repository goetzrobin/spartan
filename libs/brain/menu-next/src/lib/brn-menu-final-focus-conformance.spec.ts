import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFinalFocus } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until, wait } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<input data-testid="outside-before" />
			<div brnMenu [finalFocus]="finalFocus()">
				<button brnMenuTrigger data-testid="trigger">Open</button>
				<div brnMenuPopup *brnMenuPortal data-testid="popup">
					@if (withInputs()) {
						<input data-testid="inside-1" />
						<input data-testid="inside-2" />
					}
					<div brnMenuItem data-testid="close">Close</div>
				</div>
			</div>
			<input data-testid="outside-target" />
		</div>
	`,
})
class FinalFocusHost {
	public readonly finalFocus = signal<BrnFinalFocus>(true);
	public readonly withInputs = signal(false);
}

const outside = () => get('outside-target');

describe('BrnMenu popup focus conformance, prop: finalFocus', () => {
	let fixture: ComponentFixture<FinalFocusHost>;
	let host: FinalFocusHost;

	async function open(): Promise<void> {
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('close')).not.toBeNull());
		await settle(fixture);
	}

	async function closeWithPointer(): Promise<void> {
		await userEvent.click(get('close'));
		await until(fixture, () => expect(find('popup')).toBeNull());
		await settle(fixture);
	}

	beforeEach(() => {
		fixture = TestBed.createComponent(FinalFocusHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('uses the latest finalFocus target without moving focus while open [menu-854]', async () => {
		host.withInputs.set(true);
		host.finalFocus.set(() => get('outside-before'));
		await open();
		const inside = get('inside-1');
		inside.focus();
		expect(document.activeElement).toBe(inside);

		host.finalFocus.set(outside());
		await settle(fixture);
		expect(document.activeElement).toBe(inside);

		await closeWithPointer();
		await until(fixture, () => expect(document.activeElement).toBe(outside()));
	});

	it('focuses the trigger by default [menu-856]', async () => {
		await open();
		await closeWithPointer();

		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
	});

	it('focuses the element of a ref [menu-857]', async () => {
		await settle(fixture);
		host.finalFocus.set(outside());
		await open();
		await closeWithPointer();

		await until(fixture, () => expect(document.activeElement).toBe(outside()));
	});

	it.each([
		{ name: 'an element', returns: () => outside(), focused: () => outside() },
		{ name: 'true', returns: () => true, focused: () => get('trigger') },
		{ name: 'null', returns: () => null, focused: () => get('trigger') },
	])('focuses the right element when a function returns $name [menu-858]', async ({ returns, focused }) => {
		const calls: string[] = [];
		host.finalFocus.set((reason) => {
			calls.push(reason);
			return returns();
		});
		await open();
		await closeWithPointer();

		await until(fixture, () => expect(document.activeElement).toBe(focused()));
		expect(calls).toHaveLength(1);
	});

	it.each([
		{ name: 'false', result: false },
		{ name: 'undefined', result: undefined },
	])('does not move focus when a function returns $name [menu-860]', async ({ result }) => {
		host.withInputs.set(true);
		host.finalFocus.set(() => result);
		await open();
		get('inside-1').focus();
		await closeWithPointer();
		await wait(20);

		expect(document.activeElement).not.toBe(get('trigger'));
	});

	it('calls a function while the refs inside the popup are still set [menu-861]', async () => {
		host.withInputs.set(true);
		host.finalFocus.set(() => (find('inside-2') !== null ? outside() : true));
		await open();
		await closeWithPointer();

		await until(fixture, () => expect(document.activeElement).toBe(outside()));
	});

	it('does not move focus when `false` [menu-864]', async () => {
		host.finalFocus.set(false);
		await open();
		await until(fixture, () => expect(get('popup').contains(document.activeElement)).toBe(true));
		await closeWithPointer();
		await wait(20);

		expect(document.activeElement).not.toBe(get('trigger'));
		expect(document.activeElement).toBe(document.body);
	});
});
