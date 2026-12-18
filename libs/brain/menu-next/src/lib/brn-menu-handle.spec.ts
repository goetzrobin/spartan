import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';
import { BrnMenuHandleHost, content, expectActiveTrigger } from './brn-menu-handle-fixture.test';
import { find, get, hover, pointer, settle, until } from './brn-menu-testing.test';

async function create(
	setup: (host: BrnMenuHandleHost) => void = () => undefined,
): Promise<ComponentFixture<BrnMenuHandleHost>> {
	const fixture = TestBed.createComponent(BrnMenuHandleHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

const detached = (action: string) =>
	`BrnMenu: handle.${action}() was called while no root using this handle is mounted.`;

function warnings(warn: { mock: { calls: unknown[][] } }, text: string): number {
	return warn.mock.calls.filter(([message]) => typeof message === 'string' && message.includes(text)).length;
}

describe('BrnMenu handle, imperative actions', () => {
	it('opens by trigger id with its payload and closes [menu-652]', async () => {
		const fixture = await create();
		const { handle } = fixture.componentInstance;
		expect(find('popup')).toBeNull();
		expect(handle.isOpen()).toBe(false);
		handle.open('trigger-2');
		await until(fixture, () => expect(content()).toBe('2'));
		expect(handle.isOpen()).toBe(true);
		expectActiveTrigger(2);
		handle.close();
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(handle.isOpen()).toBe(false);
		expectActiveTrigger(null);
		fixture.destroy();
	});

	it('throws when opened with an unregistered trigger id [menu-653]', async () => {
		const fixture = await create();
		const { handle } = fixture.componentInstance;
		expect(() => handle.open('missing')).toThrow(
			'was called with the trigger id "missing", but no matching trigger is registered',
		);
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		expect(find('popup')).toBeNull();
		fixture.destroy();
	});

	it('opens with a payload of its own and no active trigger', async () => {
		const fixture = await create();
		const { handle } = fixture.componentInstance;
		handle.openWithPayload(7);
		await until(fixture, () => expect(content()).toBe('7'));
		expect(handle.triggerId()).toBeNull();
		expectActiveTrigger(null);
		handle.close();
		await until(fixture, () => expect(find('popup')).toBeNull());
		fixture.destroy();
	});
});

describe('BrnMenu handle, root ownership', () => {
	it('ignores imperative calls while no root is attached and follows the root across remounts [menu-655]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fixture = await create((host) => host.rootMounted.set(false));
		const { handle } = fixture.componentInstance;
		handle.open('trigger-1');
		handle.close();
		expect(handle.isOpen()).toBe(false);
		expect(warnings(warn, 'no root using this handle is mounted')).toBe(2);
		expect(warn).toHaveBeenCalledWith(
			`${detached('open')} The call does nothing until a menu takes the handle. ` +
				'Fix: give the handle to a menu with `[handle]` before calling `open()`.',
		);

		fixture.componentInstance.rootMounted.set(true);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		handle.open('trigger-1');
		await until(fixture, () => expect(content()).toBe('1'));
		expect(handle.isOpen()).toBe(true);

		fixture.componentInstance.rootMounted.set(false);
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		expect(find('popup')).toBeNull();

		warn.mockClear();
		handle.open('trigger-1');
		handle.close();
		expect(handle.isOpen()).toBe(false);
		expect(warnings(warn, 'no root using this handle is mounted')).toBe(2);

		fixture.componentInstance.rootMounted.set(true);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(handle.payload()).toBeNull();
		handle.open('trigger-2');
		await until(fixture, () => expect(content()).toBe('2'));
		expect(handle.isOpen()).toBe(true);
		warn.mockRestore();
		fixture.destroy();
	});

	it('drops a hover open pending when the root mounts and opens on the next hover [menu-656]', async () => {
		const fixture = await create((host) => {
			host.rootMounted.set(false);
			host.hoverable.set(true);
		});
		hover(get('trigger-1'));
		fixture.componentInstance.rootMounted.set(true);
		await settle(fixture, 100);
		expect(find('popup')).toBeNull();
		pointer('pointerleave', get('trigger-1'));
		hover(get('trigger-1'));
		await until(fixture, () => expect(content()).toBe('1'));
		expectActiveTrigger(1);
		fixture.destroy();
	});

	it('registers a detached trigger declared after the root [menu-657]', async () => {
		const fixture = await create((host) => host.late.set(true));
		await userEvent.click(get('trigger-late'));
		await until(fixture, () => expect(content()).toBe('9'));
		expect(get('trigger-late').getAttribute('aria-expanded')).toBe('true');
		fixture.destroy();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [handle]="handle" [anchor]="anchored() ? anchorElement : undefined">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div #anchorElement data-testid="anchor">Anchor</div>
	`,
})
class UnpositionedHost {
	public readonly handle = createBrnMenuHandle<string>();
	public readonly anchored = signal(false);
}

describe('BrnMenu handle with nothing to position against', () => {
	it('throws when opened with no trigger and no anchor', async () => {
		const fixture = TestBed.createComponent(UnpositionedHost);
		await settle(fixture);
		const { handle } = fixture.componentInstance;
		const message =
			'BrnMenu: handle.open() was called while the menu has no trigger and no anchor. ' +
			'A menu positions its popup against a trigger or an anchor. ' +
			'Fix: give a trigger the handle, or set `anchor` on the menu.';
		expect(() => handle.open()).toThrow(message);
		expect(() => handle.openWithPayload('x')).toThrow(message.replace('open()', 'openWithPayload()'));
		await settle(fixture);
		expect(find('popup')).toBeNull();
		fixture.destroy();
	});

	it('opens against its anchor when it has no trigger', async () => {
		const fixture = TestBed.createComponent(UnpositionedHost);
		fixture.componentInstance.anchored.set(true);
		await settle(fixture);
		fixture.componentInstance.handle.open();
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		fixture.destroy();
	});
});
