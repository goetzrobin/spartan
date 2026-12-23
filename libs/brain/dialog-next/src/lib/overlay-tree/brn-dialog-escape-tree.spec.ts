import { TestBed } from '@angular/core/testing';
import { BrnOverlayTree } from '@spartan-ng/brain/popover-next';
import { brnDialogChangeDetectionModes } from '../brn-dialog-testing';

function element(tag: string, parent: Element = document.body): HTMLElement {
	const node = document.createElement(tag);
	parent.append(node);
	return node;
}

function dialog(tree: BrnOverlayTree, log: string[], name: string): { popup: HTMLElement; leave: () => void } {
	const popup = element('div');
	const trigger = element('button');
	const membership = tree.register({
		elements: () => [popup, trigger],
		popup: () => popup,
		opener: () => trigger,
		roots: () => [],
		origin: () => null,
		holdsFocus: () => false,
		kind: () => 'popup',
		takesOutsidePress: () => true,
		takesEscape: () => true,
		pressPolicy: () => ({ mouse: 'intentional', touch: 'drag' }),
		watchesCloseRequests: () => false,
		onOutsidePress: () => undefined,
		onEscape: () => {
			log.push(name);
			return { dismissed: true, propagation: 'allowed' } as const;
		},
		onFocusOut: () => undefined,
	});
	return { popup, leave: membership.leave };
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog Escape in the overlay tree (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		document.body.innerHTML = '';
	});

	it('gives Escape to the non-modal dialog opened last, while focus is in the modal dialog below it [ngdlg-85]', () => {
		const tree = TestBed.inject(BrnOverlayTree);
		const log: string[] = [];
		const modal = dialog(tree, log, 'modal');
		const nonModal = dialog(tree, log, 'non-modal');
		const field = element('input', modal.popup);
		field.focus();

		field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		expect(log).toEqual(['non-modal']);

		nonModal.leave();
		field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		expect(log).toEqual(['non-modal', 'modal']);
		modal.leave();
	});
});
