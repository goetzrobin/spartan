import { RULE_NAME, rule } from '../overlay-true-events';
import { run } from './tester';

const options = [{ engineFiles: ['/popover-next/src/lib/'] }];
const engine = '/repo/libs/brain/popover-next/src/lib/brn-popover.ts';
const wrapper = '/repo/libs/brain/tooltip-next/src/lib/brn-tooltip.ts';
const listening = '@Directive({ host: { "(click)": "press()" } }) class A { press() { BODY } }';

function directive(body: string): string {
	return listening.replace('BODY', body);
}

run(RULE_NAME, rule, {
	valid: [
		{ code: directive('this._popover.send({ type: "trigger-press", trigger, input });'), filename: wrapper, options },
		{ code: directive('this._popover()?.send({ type: "hover-leave", closeDelay: 0 });'), filename: wrapper, options },
		{ code: directive('this.send({ type: "close-press" });'), filename: wrapper, options },
		{ code: directive('popover.send({ type: "program-open", trigger: null });'), filename: wrapper, options },
		{
			code: 'class A { @HostListener("click") press() { this._popover.send({ type: "close-press" }); } }',
			filename: wrapper,
			options,
		},
		{
			code: 'class A { constructor() { el.addEventListener("x", () => this._popover.send({ type: "popup-press" })); } }',
			filename: wrapper,
			options,
		},
		{
			code: 'class A { run() { this.send(event); this._host.send({ type: "timer-elapsed", timer, trigger }); } }',
			filename: engine,
			options,
		},
		{
			code: 'class A { run() { this.target()?.send({ type: "trigger-removed", trigger }); } }',
			filename: engine,
			options,
		},
		{ code: directive('this._popover.emit({ type: "focus-out" });'), filename: wrapper, options },
	],
	invalid: [
		{
			code: directive('entry.menu.popover.send({ type: "close-press" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignPopover', data: { receiver: 'entry.menu.popover' } }],
		},
		{
			code: directive('this._menu.popover.send({ type: "trigger-press", trigger, input });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignPopover' }],
		},
		{
			code: directive('root.popover.send({ type: "close-press" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignPopover' }],
		},
		{
			code: directive('owner.target()?.send({ type: "program-close" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignPopover' }],
		},
		{
			code: 'class A { run() { other.popover.send(event); } }',
			filename: engine,
			options,
			errors: [{ messageId: 'foreignPopover' }],
		},
		{
			code: directive('this._popover.send({ type: "focus-out" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'engineEvent', data: { type: 'focus-out' } }],
		},
		{
			code: directive('this._popover.send({ type: "timer-elapsed", timer: "hover-open", trigger });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'engineEvent' }],
		},
		{
			code: directive('this._popover.send({ type: "unmount" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'engineEvent' }],
		},
		{
			code: directive('this._popover.send({ type: "an-event-added-later" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'engineEvent' }],
		},
		{
			code: directive('this._popover.send(event);'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
		{
			code: directive('this._popover.send({ type: open ? "program-open" : "program-close" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
		{
			code: '@Injectable() class State { close() { this.popover.send({ type: "close-press" }); } }',
			filename: wrapper,
			options,
			errors: [{ messageId: 'notAnAdapter', data: { type: 'close-press' } }],
		},
		{
			code: '@Directive({ host: { role: "menubar", "[attr.x]": "y()" } }) class A { go() { this._popover.send({ type: "hover-leave", closeDelay: 0 }); } }',
			filename: wrapper,
			options,
			errors: [{ messageId: 'notAnAdapter' }],
		},
		{ code: directive('this._popover.send({ type: "focus-out" });'), errors: [{ messageId: 'engineEvent' }] },
	],
});
