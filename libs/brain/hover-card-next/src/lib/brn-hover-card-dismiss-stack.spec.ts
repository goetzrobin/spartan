import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnHoverCardImports } from '../index';

const modes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard [open]="first()" (openChangeDetails)="changed('first', $event)">
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="first">First</div>
		</div>
		<div brnHoverCard [open]="second()" (openChangeDetails)="changed('second', $event)">
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="second">Second</div>
		</div>
	`,
})
class TwoInstancesHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: { id: 'first' | 'second'; details: BrnPopoverChangeDetails }[] = [];

	protected changed(id: 'first' | 'second', details: BrnPopoverChangeDetails): void {
		this.changes.push({ id, details });
		this[id].set(details.open);
	}
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

function focusedTarget(): Element {
	return document.activeElement ?? document.body;
}

function pressEscape(): boolean {
	return focusedTarget().dispatchEvent(escapeOn());
}

function fire(target: Element, type: string, init: PointerEventInit = {}): boolean {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	return target.dispatchEvent(
		type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options),
	);
}

function clickMouse(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'mouse', button: 0 });
	fire(target, 'mousedown', { button: 0 });
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

describe.each(modes)('BrnHoverCard popup dismiss conformance with two instances (%s)', (_mode, providers) => {
	describe.each([
		{ order: 'declaration order', earlier: 'first', later: 'second' },
		{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
	] as const)('two instances opened in $order', ({ order, earlier, later }) => {
		let fixture: ComponentFixture<TwoInstancesHost>;
		let two: TwoInstancesHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(TwoInstancesHost);
			two = fixture.componentInstance;
			two[earlier].set(true);
			await until(fixture, () => find(earlier) !== null);
			two[later].set(true);
			await until(fixture, () => find(later) !== null);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it(`closes only the later of two instances opened in ${order} on Escape, and the earlier on the next [pc-147]`, async () => {
			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
			]);
			await settle(fixture);

			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
				[earlier, false, 'escape-key'],
			]);
		});

		it.each([
			{ name: 'keeps both open', pressed: 'later', closesLater: false },
			{ name: 'closes the later', pressed: 'earlier', closesLater: true },
		] as const)(
			`$name on a press inside the $pressed of two instances opened in ${order} [pc-159]`,
			async ({ pressed, closesLater }) => {
				clickMouse(get(pressed === 'later' ? later : earlier));
				await settle(fixture);

				expect(two.changes.filter(({ id }) => id === earlier)).toEqual([]);
				expect(two.changes.filter(({ id }) => id === later)).toHaveLength(closesLater ? 1 : 0);
			},
		);
	});
});
