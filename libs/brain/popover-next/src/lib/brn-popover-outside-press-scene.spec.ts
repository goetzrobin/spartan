import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { clickMouse, find, get, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnOutsidePressScene } from './model/brn-popover-outside-press';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="modal()">
			<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="0" data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				Popup
				<button brnPopoverClose>Close</button>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class SceneHost {
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly popover = viewChild.required(BrnPopover);
}

function hover(target: Element): void {
	for (const type of ['pointerenter', 'pointermove']) {
		target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', bubbles: type === 'pointermove' }));
	}
}

describe.each(brnChangeDetectionModes)('the scene an outside press policy is asked with (%s)', (_mode, providers) => {
	it.each([
		{ by: 'code', modal: false, focus: 'free', blocksPage: false, cover: 'none' },
		{ by: 'code', modal: 'trap-focus', focus: 'trapped', blocksPage: false, cover: 'none' },
		{ by: 'code', modal: true, focus: 'trapped', blocksPage: true, cover: 'backdrop' },
		{ by: 'hover', modal: true, focus: 'trapped', blocksPage: true, cover: 'none' },
	] as const)(
		'is $focus, $blocksPage and $cover for modal $modal opened by $by',
		async ({ by, modal, focus, blocksPage, cover }) => {
			TestBed.configureTestingModule({ providers });
			const fixture = TestBed.createComponent(SceneHost);
			fixture.componentInstance.modal.set(modal);
			await until(fixture, () => fixture.componentInstance.popover().modal() === modal);
			const popover = fixture.componentInstance.popover();
			const scenes: BrnOutsidePressScene[] = [];
			popover.behavior.use({
				outsidePress: (scene) => {
					scenes.push(scene);
					return { mouse: 'sloppy', touch: 'sloppy' };
				},
			});
			if (by === 'code') popover.api.open();
			else hover(get('trigger'));
			await until(fixture, () => find('popup') !== null);
			clickMouse(document.querySelector<HTMLElement>('[data-brn-popover-backdrop]') ?? get('outside'));
			expect(popover.isOpen()).toBe(false);
			expect(scenes.length).toBeGreaterThan(0);
			for (const scene of scenes) {
				expect(scene).toMatchObject({ modality: { focus, blocksPage }, cover });
			}
			fixture.destroy();
		},
	);
});

describe('an overlay in the tree that has no policy, because it is not open', () => {
	it.each([
		{ policy: null, closes: 0 },
		{ policy: { mouse: 'sloppy', touch: 'sloppy' }, closes: 1 },
	] as const)('takes $closes outside presses with the policy $policy', ({ policy, closes }) => {
		const popup = document.body.appendChild(document.createElement('div'));
		let presses = 0;
		const member = TestBed.inject(BrnOverlayTree).register({
			elements: () => [popup],
			popup: () => popup,
			backdrop: () => null,
			opener: () => null,
			origin: () => null,
			holdsFocus: () => false,
			kind: () => 'popup',
			roots: () => [],
			takesOutsidePress: () => true,
			pressPolicy: () => policy,
			watchesCloseRequests: () => false,
			onOutsidePress: () => {
				presses++;
			},
			onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
			onFocusOut: () => undefined,
		});
		clickMouse(document.body);
		member.leave();
		popup.remove();
		expect(presses).toBe(closes);
	});
});
