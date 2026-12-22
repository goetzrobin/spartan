import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { clickMouse, find, get, moveTouch, startTouch, tapWithTouch, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnOutsidePressSetting } from './model/brn-popover-outside-press';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (ready()) {
			<div
				brnPopover
				defaultOpen
				[modal]="modal()"
				[outsidePress]="outsidePress()"
				(openChangeDetails)="$event.open ? 0 : closedBy.push($event.event?.type)"
			>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Popup</div>
			</div>
		}
		<div data-testid="outside">Outside</div>
	`,
})
class SettingHost {
	public readonly ready = signal(false);
	public readonly modal = signal(false);
	public readonly outsidePress = signal<BrnOutsidePressSetting | undefined>(undefined);
	public readonly closedBy: (string | undefined)[] = [];
}

type Gesture = 'mouse' | 'tap' | 'drag';

function perform(gesture: Gesture, target: HTMLElement): void {
	switch (gesture) {
		case 'mouse': {
			clickMouse(target);
			return;
		}
		case 'tap': {
			tapWithTouch(target);
			return;
		}
		case 'drag': {
			startTouch(target);
			moveTouch(target, 12);
		}
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover, the outsidePress setting (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<SettingHost>;

	async function open(setting: BrnOutsidePressSetting | undefined, modal: boolean): Promise<HTMLElement> {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(SettingHost);
		fixture.componentInstance.outsidePress.set(setting);
		fixture.componentInstance.modal.set(modal);
		fixture.componentInstance.ready.set(true);
		await until(fixture, () => find('popup') !== null);
		if (!modal) return get('outside');
		const backdrop = document.querySelector<HTMLElement>('[data-brn-popover-backdrop]');
		if (backdrop === null) throw new Error('The modal popover has no backdrop.');
		return backdrop;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ setting: undefined, modal: false, mouse: 'click', tap: 'click', drag: 'touchmove' },
		{ setting: 'component', modal: false, mouse: 'click', tap: 'click', drag: 'touchmove' },
		{ setting: 'component', modal: true, mouse: 'click', tap: 'click', drag: undefined },
		{ setting: 'intentional', modal: false, mouse: 'click', tap: 'click', drag: undefined },
		{ setting: 'sloppy', modal: false, mouse: 'pointerdown', tap: 'mousedown', drag: 'touchmove' },
		{ setting: 'sloppy', modal: true, mouse: 'pointerdown', tap: 'mousedown', drag: 'touchmove' },
		{
			setting: { mouse: 'sloppy', touch: 'intentional' },
			modal: false,
			mouse: 'pointerdown',
			tap: 'click',
			drag: undefined,
		},
	] as const)('with $setting and modal $modal: closes on $mouse, $tap and $drag', async ({ setting, modal, ...on }) => {
		for (const gesture of ['mouse', 'tap', 'drag'] as const) {
			const target = await open(setting, modal);
			perform(gesture, target);
			expect([gesture, fixture.componentInstance.closedBy]).toEqual([gesture, on[gesture] ? [on[gesture]] : []]);
			fixture.destroy();
			TestBed.resetTestingModule();
		}
	});
});
