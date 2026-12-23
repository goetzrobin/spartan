import { brnComposedContains, brnPx, type BrnTimeCommand, type BrnTimeExecutor } from '@spartan-ng/brain/core';
import {
	brnDrawerActiveElement,
	brnDrawerAnimateScroll,
	brnDrawerContainedField,
	brnDrawerDispatchKeyboardClick,
	brnDrawerFocusWithoutScroll,
	brnDrawerKeyboardScroller,
	brnDrawerKeyboardViewport,
	brnDrawerOverrideGeometry,
	brnDrawerPageScroll,
	brnDrawerRestoreGeometry,
} from './brn-drawer-keyboard-dom';
import type { BrnDrawerKeyboardCommand, BrnDrawerKeyboardEvent } from './model/brn-drawer-keyboard-model';

export const BRN_DRAWER_KEYBOARD_INSET = '--drawer-keyboard-inset';

export type BrnDrawerKeyboardTimer = 'align' | 'realign' | 'tap-focus';
export type BrnDrawerKeyboardTimeCommand = Extract<
	BrnTimeCommand<BrnDrawerKeyboardTimer>,
	{ readonly type: 'after-frame' | 'after-delay' }
>;

export interface BrnDrawerKeyboardRunTarget {
	readonly view: Window;
	readonly time: BrnTimeExecutor<BrnDrawerKeyboardTimeCommand>;
	afterRender(read: () => void): void;
	listen(): void;
	unlisten(): void;
	send(event: BrnDrawerKeyboardEvent<HTMLElement>): void;
}

function brnRunDrawerKeyboardMeasure(
	command: Extract<
		BrnDrawerKeyboardCommand<HTMLElement>,
		{ type: 'read-session' | 'measure-page' | 'measure-viewport' | 'measure-scroller' | 'measure-scroll' }
	>,
	target: BrnDrawerKeyboardRunTarget,
): void {
	const view = target.view;
	switch (command.type) {
		case 'read-session': {
			target.send({
				type: 'session-read',
				layoutHeight: brnPx(view.innerHeight),
				layoutWidth: brnPx(view.innerWidth),
				active: brnDrawerContainedField(command.root, brnDrawerActiveElement(view.document)),
			});
			return;
		}
		case 'measure-page': {
			target.send({
				type: 'page-measured',
				contained: brnComposedContains(command.root, command.field),
				scroll: brnDrawerPageScroll(view),
				viewport: brnDrawerKeyboardViewport(view),
			});
			return;
		}
		case 'measure-viewport': {
			target.send({ type: 'viewport-measured', viewport: brnDrawerKeyboardViewport(view) });
			return;
		}
		case 'measure-scroller': {
			target.send({
				type: 'scroller-measured',
				viewport: command.viewport,
				scroller: brnDrawerKeyboardScroller(command.field, command.root),
			});
			return;
		}
		case 'measure-scroll': {
			const rect = command.field.getBoundingClientRect();
			target.send({
				type: 'scroll-measured',
				scroller: command.scroller,
				band: command.band,
				reading: {
					scrollTop: brnPx(command.scroller.scrollTop),
					scrollHeight: brnPx(command.scroller.scrollHeight),
					clientHeight: brnPx(command.scroller.clientHeight),
					fieldTop: brnPx(rect.top),
					fieldBottom: brnPx(rect.bottom),
				},
			});
			return;
		}
	}
}

function brnRunDrawerKeyboardTime(
	command: Extract<
		BrnDrawerKeyboardCommand<HTMLElement>,
		{
			type:
				| 'request-frame'
				| 'cancel-frame'
				| 'start-realign'
				| 'cancel-realign'
				| 'start-tap-focus-timer'
				| 'cancel-tap-focus-timer';
		}
	>,
	time: BrnTimeExecutor<BrnDrawerKeyboardTimeCommand>,
): void {
	switch (command.type) {
		case 'request-frame': {
			time.cancel('align');
			time.run({ type: 'after-frame', token: 'align' });
			return;
		}
		case 'cancel-frame': {
			time.cancel('align');
			return;
		}
		case 'start-realign': {
			time.cancel('realign');
			time.run({ type: 'after-delay', delay: command.delay, token: 'realign' });
			return;
		}
		case 'cancel-realign': {
			time.cancel('realign');
			return;
		}
		case 'start-tap-focus-timer': {
			time.cancel('tap-focus');
			time.run({ type: 'after-delay', delay: command.delay, token: 'tap-focus' });
			return;
		}
		case 'cancel-tap-focus-timer': {
			time.cancel('tap-focus');
			return;
		}
	}
}

export function brnRunDrawerKeyboardCommand(
	command: BrnDrawerKeyboardCommand<HTMLElement>,
	target: BrnDrawerKeyboardRunTarget,
): void {
	switch (command.type) {
		case 'listen': {
			target.listen();
			return;
		}
		case 'unlisten': {
			target.unlisten();
			return;
		}
		case 'settle-base': {
			target.afterRender(() => {
				target.send({ type: 'base-settled', scroll: brnDrawerPageScroll(target.view) });
			});
			return;
		}
		case 'read-session':
		case 'measure-page':
		case 'measure-viewport':
		case 'measure-scroller':
		case 'measure-scroll': {
			brnRunDrawerKeyboardMeasure(command, target);
			return;
		}
		case 'request-frame':
		case 'cancel-frame':
		case 'start-realign':
		case 'cancel-realign':
		case 'start-tap-focus-timer':
		case 'cancel-tap-focus-timer': {
			brnRunDrawerKeyboardTime(command, target.time);
			return;
		}
		case 'set-inset': {
			command.root.style.setProperty(BRN_DRAWER_KEYBOARD_INSET, `${command.inset}px`);
			return;
		}
		case 'remove-inset': {
			command.root.style.removeProperty(BRN_DRAWER_KEYBOARD_INSET);
			return;
		}
		case 'apply-slack': {
			command.scroller.style.overflowAnchor = 'none';
			command.scroller.style.paddingBottom = `${command.paddingBottom}px`;
			command.scroller.style.scrollPaddingBottom = `${command.scrollPaddingBottom}px`;
			return;
		}
		case 'restore-slack': {
			command.scroller.style.overflowAnchor = command.baseline.overflowAnchor;
			command.scroller.style.paddingBottom = command.baseline.paddingBottom;
			command.scroller.style.scrollPaddingBottom = command.baseline.scrollPaddingBottom;
			return;
		}
		case 'scroll-window': {
			target.view.scrollTo({ left: command.x, top: command.y, behavior: 'instant' });
			return;
		}
		case 'scroll-to': {
			brnDrawerAnimateScroll(command.scroller, command.top);
			return;
		}
		case 'override-geometry': {
			brnDrawerOverrideGeometry(command.field, command.translateY);
			return;
		}
		case 'restore-geometry': {
			brnDrawerRestoreGeometry(command.field, command.previous);
			return;
		}
		case 'focus': {
			command.field.focus({ preventScroll: true });
			return;
		}
		case 'focus-without-scroll': {
			brnDrawerFocusWithoutScroll(command.field);
			return;
		}
		case 'dispatch-click': {
			brnDrawerDispatchKeyboardClick(command.target, command);
			return;
		}
		case 'restore-focus-options': {
			if (brnDrawerActiveElement(command.field.ownerDocument) === command.field) {
				command.field.focus({ preventScroll: true });
			}
			return;
		}
	}
}
