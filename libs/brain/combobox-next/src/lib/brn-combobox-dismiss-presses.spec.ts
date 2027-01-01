import { ChangeDetectionStrategy, Component, inputBinding, input as ngInput, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import {
	cancelTouch,
	clickMouse,
	clickOfTouch,
	fire,
	moveTouch,
	pressEscape,
	pressMouse,
	reasons,
	startTouch,
	touchBeforeClick,
} from './brn-combobox-press-testing.test';
import { find, get, settle, until } from './brn-combobox-testing.test';

const CLOSED_OUTSIDE = [{ open: false, reason: 'outside-press' }];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChangeDetails)="changed($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="popup"><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class PressHost {
	public readonly open = signal(true);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (openChangeDetails)="changes.push($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal="let ctx; container: container()">
				<div brnComboboxList data-testid="popup"><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class ShadowHost {
	public readonly container = ngInput.required<ShadowRoot>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

function shown(): boolean {
	return find('popup')?.checkVisibility() ?? false;
}

describe('ComboboxRoot.test.tsx › popupDismissConformanceTests on the rewrite, presses and compositions', () => {
	let fixture: ComponentFixture<PressHost>;
	let host: PressHost;

	afterEach(() => fixture.destroy());

	async function opened(): Promise<HTMLElement> {
		fixture = TestBed.createComponent(PressHost);
		host = fixture.componentInstance;
		await until(fixture, () => expect(shown()).toBe(true));
		await settle(fixture);
		return get('outside');
	}

	async function setOpen(open: boolean): Promise<void> {
		host.open.set(open);
		await until(fixture, () => expect(shown()).toBe(open));
		await settle(fixture);
	}

	const compose = (type: string) => document.body.dispatchEvent(new CompositionEvent(type, { bubbles: true }));

	it('dismisses a reopened popup when the composition ended while it was closed', async () => {
		await opened();
		compose('compositionstart');
		await setOpen(false);
		compose('compositionend');
		await setOpen(true);
		host.changes.splice(0);

		pressEscape();
		await settle(fixture);

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
	});

	it.each(['mouse', 'pen'] as const)(
		'closes on the outside %s press, before its click [cbx-879]',
		async (pointerType) => {
			const outside = await opened();
			pressMouse(outside, pointerType);

			expect(reasons(host.changes)).toEqual(CLOSED_OUTSIDE);
		},
	);

	it.each([
		{ name: 'scrolls', distance: 12 },
		{ name: 'is canceled', distance: 0 },
	])('stays open when an outside touch $name, then dismisses on a fresh tap [cbx-892]', async ({ distance }) => {
		const outside = await opened();
		fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
		startTouch(outside);
		moveTouch(outside, distance);
		cancelTouch(outside, distance);
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(shown()).toBe(true);

		touchBeforeClick(outside);
		clickOfTouch(outside);

		expect(reasons(host.changes)).toEqual(CLOSED_OUTSIDE);
	});
});

describe('ComboboxRoot.test.tsx › popupDismissConformanceTests on the rewrite, in a shadow root', () => {
	it.each(['another element in the same shadow root', 'the page outside the shadow root'])(
		'closes on a press on %s when rendered in a shadow root [cbx-874]',
		async (target) => {
			const page = document.body.appendChild(document.createElement('div'));
			const shadowRoot = page.attachShadow({ mode: 'open' });
			const inShadow = (id: string) => shadowRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`);
			const fixture = TestBed.createComponent(ShadowHost, {
				bindings: [inputBinding('container', () => shadowRoot)],
			});
			try {
				shadowRoot.append(fixture.nativeElement);
				await settle(fixture);
				const trigger = inShadow('trigger');
				const outside = target.startsWith('another') ? inShadow('outside') : document.body;
				if (trigger === null || outside === null) throw new Error('nothing is rendered in the shadow root');
				clickMouse(trigger);
				await until(fixture, () => expect(inShadow('popup')?.checkVisibility()).toBe(true));
				await settle(fixture);
				const { changes } = fixture.componentInstance;
				changes.splice(0);

				clickMouse(outside);

				expect(reasons(changes)).toEqual(CLOSED_OUTSIDE);
			} finally {
				fixture.destroy();
				page.remove();
			}
		},
	);
});
