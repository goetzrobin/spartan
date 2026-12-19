import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';
import {
	BrnMenuHandleHost,
	type BrnMenuTriggerMode,
	content,
	expectActiveTrigger,
} from './brn-menu-handle-fixture.test';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [disabled]="outerDisabled()">
			<button brnMenuTrigger data-testid="outer">Outer</button>
			<button brnMenuTrigger [handle]="handle" data-testid="detached">Detached</button>
		</div>
		<div brnMenu [handle]="handle" [disabled]="!outerDisabled()"></div>
	`,
})
class NestedDetachedHost {
	public readonly handle = createBrnMenuHandle();
	public readonly outerDisabled = signal(true);
}

async function create(
	mode: BrnMenuTriggerMode,
	setup: (host: BrnMenuHandleHost) => void = () => undefined,
): Promise<ComponentFixture<BrnMenuHandleHost>> {
	const fixture = TestBed.createComponent(BrnMenuHandleHost);
	fixture.componentInstance.mode.set(mode);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function pressThrough(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const trigger = get(id);
	trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

function expectAlignedWith(trigger: HTMLElement): void {
	const popup = get('popup').getBoundingClientRect();
	const box = trigger.getBoundingClientRect();
	expect(Math.abs(popup.left - box.left)).toBeLessThan(1);
	expect(popup.top).toBeGreaterThanOrEqual(box.bottom - 1);
}

describe.each<BrnMenuTriggerMode>(['contained', 'detached'])('BrnMenu with several %s triggers', (mode) => {
	it('opens with any trigger on click and marks only that trigger as active [menu-642]', async () => {
		const fixture = await create(mode, (host) => host.numbers.set([1, 2, 3]));
		expect(find('popup')).toBeNull();
		expectActiveTrigger(null, 3);
		for (const number of [1, 2, 3]) {
			await userEvent.click(get(`trigger-${number}`));
			await until(fixture, () => expect(find('popup')).not.toBeNull());
			expectActiveTrigger(number, 3);
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(find('popup')).toBeNull());
			expectActiveTrigger(null, 3);
		}
		fixture.destroy();
	});

	it('sets the payload of the active trigger and renders content based on it [menu-643]', async () => {
		const fixture = await create(mode);
		await userEvent.click(get('trigger-1'));
		await until(fixture, () => expect(content()).toBe('1'));
		await pressThrough(fixture, 'trigger-2');
		await until(fixture, () => expect(content()).toBe('2'));
		expectActiveTrigger(2);
		fixture.destroy();
	});

	it('reports the trigger the popup was opened from for an Escape close [menu-644]', async () => {
		const fixture = await create(mode);
		await userEvent.click(get('trigger-2'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		expectActiveTrigger(2);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(fixture.componentInstance.details.at(-1)).toMatchObject({
			open: false,
			reason: 'escape-key',
			triggerId: 'trigger-2',
		});
		fixture.destroy();
	});

	it('reports no trigger for a close once the trigger the popup was opened from has unmounted [menu-645]', async () => {
		const fixture = await create(mode);
		await userEvent.click(get('trigger-2'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		fixture.componentInstance.numbers.set([1]);
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(fixture.componentInstance.details.at(-1)).toMatchObject({ open: false, triggerId: null });
		fixture.destroy();
	});

	it('reuses the popup DOM nodes when switching triggers [menu-646]', async () => {
		const fixture = await create(mode);
		await userEvent.click(get('trigger-1'));
		await until(fixture, () => expect(content()).toBe('1'));
		const popup = get('popup');
		await pressThrough(fixture, 'trigger-2');
		await until(fixture, () => expect(content()).toBe('2'));
		expect(get('popup')).toBe(popup);
		fixture.destroy();
	});

	it('marks the trigger matching a controlled `triggerId` as active [menu-647]', async () => {
		const fixture = await create(mode, (host) => {
			host.open.set(true);
			host.triggerId.set('trigger-2');
		});
		await until(fixture, () => expect(content()).toBe('2'));
		expectActiveTrigger(2);
		fixture.destroy();
	});

	it('opens initially with the payload of a non-first `defaultTriggerId` [menu-648]', async () => {
		const fixture = await create(mode, (host) => {
			host.numbers.set([1, 2, 3]);
			host.defaultOpen.set(true);
			host.defaultTriggerId.set('trigger-2');
		});
		await until(fixture, () => expect(content()).toBe('2'));
		expectActiveTrigger(2, 3);
		fixture.destroy();
	});

	it('allows controlling the open state and active trigger programmatically [menu-649]', async () => {
		const fixture = await create(mode, (host) => {
			host.open.set(false);
			host.triggerId.set(null);
			host.onChange.set((details) => {
				host.triggerId.set(details.triggerId);
				host.open.set(details.open);
			});
		});
		await userEvent.click(get('open-1'));
		await until(fixture, () => expect(content()).toBe('1'));
		expectActiveTrigger(1);
		await until(fixture, () => expectAlignedWith(get('trigger-1')));
		get('open-2').click();
		await until(fixture, () => expect(content()).toBe('2'));
		expectActiveTrigger(2);
		await until(fixture, () => expectAlignedWith(get('trigger-2')));
		fixture.componentInstance.open.set(false);
		await until(fixture, () => expect(find('popup')).toBeNull());
		expectActiveTrigger(null);
		fixture.destroy();
	});
});

describe('BrnMenu detached trigger, prop: disabled', () => {
	it('reads its own root, not an enclosing BrnMenu [menu-794]', async () => {
		const fixture = TestBed.createComponent(NestedDetachedHost);
		await settle(fixture);
		expect(get('outer').hasAttribute('disabled')).toBe(true);
		expect(get('detached').hasAttribute('disabled')).toBe(false);

		fixture.componentInstance.outerDisabled.set(false);
		await settle(fixture);

		expect(get('outer').hasAttribute('disabled')).toBe(false);
		expect(get('detached').hasAttribute('disabled')).toBe(true);
		fixture.destroy();
	});
});
