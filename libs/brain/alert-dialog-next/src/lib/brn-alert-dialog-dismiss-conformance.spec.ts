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
import { userEvent } from 'vitest/browser';
import { BrnAlertDialogImports } from '../index';

const modes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialog defaultOpen (openChangeDetails)="changed($event)">
			<div
				brnAlertDialogPopup
				*brnAlertDialogPortal
				data-testid="popup"
				style="position: fixed; top: 100px; left: 100px"
			>
				<button>Inside</button>
			</div>
		</div>
	`,
})
class DismissHost {
	public readonly cancels = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.cancels()) details.cancel();
	}
}

@Component({
	imports: [BrnAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAlertDialog [open]="first()" (openChangeDetails)="changed('first', $event)">
			<div brnAlertDialogPopup *brnAlertDialogPortal data-testid="first"><button>First</button></div>
		</div>
		<div brnAlertDialog [open]="second()" (openChangeDetails)="changed('second', $event)">
			<div brnAlertDialogPopup *brnAlertDialogPortal data-testid="second"><button>Second</button></div>
		</div>
	`,
})
class TwoInstancesHost {
	public readonly first = signal(false);
	public readonly second = signal(false);
	public readonly changes: string[] = [];

	protected changed(id: 'first' | 'second', details: BrnPopoverChangeDetails): void {
		this.changes.push(`${id}:${details.open}:${details.reason}`);
		this[id].set(details.open);
	}
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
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

const focused = () => document.activeElement ?? document.body;
const compose = (type: string) => focused().dispatchEvent(new CompositionEvent(type, { bubbles: true }));

describe.each(modes)('BrnAlertDialog popup dismiss conformance (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	describe('one instance', () => {
		let fixture: ComponentFixture<DismissHost>;
		let host: DismissHost;
		const reasons = () => host.changes.map(({ open, reason }) => `${open}:${reason}`);

		beforeEach(async () => {
			fixture = TestBed.createComponent(DismissHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup')?.contains(document.activeElement) === true);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('prevents the default action of the Escape key that closes it', async () => {
			const notCanceled = focused().dispatchEvent(escapeOn());

			expect(notCanceled).toBe(false);
			expect(reasons()).toEqual(['false:escape-key']);
			await until(fixture, () => find('popup') === null);
		});

		it('passes the Escape keydown to onOpenChange', () => {
			const event = escapeOn();

			focused().dispatchEvent(event);

			expect(reasons()).toEqual(['false:escape-key']);
			expect(host.changes[0]?.event).toBe(event);
		});

		it('keeps the default action of an Escape key whose close is canceled', async () => {
			host.cancels.set(true);

			const notCanceled = focused().dispatchEvent(escapeOn());
			await settle(fixture);

			expect(reasons()).toEqual(['false:escape-key']);
			expect(notCanceled).toBe(true);
			expect(find('popup')).not.toBeNull();
		});

		it('dismisses after a composition is dropped without compositionend', async () => {
			compose('compositionstart');
			await userEvent.keyboard('{Escape}');

			expect(reasons()).toEqual(['false:escape-key']);
			await until(fixture, () => find('popup') === null);
		});

		it('dismisses on an Escape after the composition ends', async () => {
			compose('compositionstart');
			focused().dispatchEvent(escapeOn({ isComposing: true }));
			compose('compositionend');
			await new Promise((resolve) => setTimeout(resolve, 10));
			expect(host.changes).toEqual([]);

			focused().dispatchEvent(escapeOn());

			expect(reasons()).toEqual(['false:escape-key']);
		});

		it.each([
			{ name: 'isComposing', init: { isComposing: true, keyCode: 27 } },
			{ name: 'keyCode 229', init: { isComposing: false, keyCode: 229 } },
		])('preserves the popup for an IME Escape identified by $name', async ({ init }) => {
			focused().dispatchEvent(escapeOn(init));
			await settle(fixture);

			expect(find('popup')).not.toBeNull();
			expect(host.changes).toEqual([]);
		});

		it('stays open on an outside click', async () => {
			const backdrop = document.querySelector('[data-brn-popover-backdrop]');
			if (backdrop === null) throw new Error('the alert dialog has no backdrop');
			await userEvent.click(backdrop, { position: { x: 5, y: 5 } });
			await settle(fixture);

			expect(host.changes).toEqual([]);
			expect(find('popup')).not.toBeNull();
		});
	});

	it.each([
		{ order: 'declaration order', earlier: 'first', later: 'second' },
		{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
	] as const)(
		'closes only the later of two instances opened in $order on Escape, and the earlier on the next',
		async ({ earlier, later }) => {
			const fixture = TestBed.createComponent(TwoInstancesHost);
			const host = fixture.componentInstance;
			host[earlier].set(true);
			await until(fixture, () => find(earlier) !== null);
			host[later].set(true);
			await until(fixture, () => find(later) !== null);

			focused().dispatchEvent(escapeOn());
			expect(host.changes).toEqual([`${later}:false:escape-key`]);
			await settle(fixture);

			focused().dispatchEvent(escapeOn());
			expect(host.changes).toEqual([`${later}:false:escape-key`, `${earlier}:false:escape-key`]);
			fixture.destroy();
		},
	);
});
