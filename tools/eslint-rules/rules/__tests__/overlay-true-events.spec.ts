import path from 'node:path';
import { RULE_NAME, rule } from '../overlay-true-events';
import { run, runTyped } from './tester';

const options = [{ untyped: { home: ['/popover-next/src/lib/'] } }];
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
		{
			code: 'class A { private readonly _host = { send: (event) => this._popover.send(event) }; }',
			filename: wrapper,
			options,
		},
		{
			code: 'class A { send(event) { this._model.send(event); } }',
			filename: wrapper,
			options,
		},
	],
	invalid: [
		{
			code: directive('entry.menu.popover.send({ type: "close-press" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignModel', data: { receiver: 'entry.menu.popover' } }],
		},
		{
			code: directive('this._menu.popover.send({ type: "trigger-press", trigger, input });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignModel' }],
		},
		{
			code: directive('root.popover.send({ type: "close-press" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignModel' }],
		},
		{
			code: directive('owner.target()?.send({ type: "program-close" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'foreignModel' }],
		},
		{
			code: 'class A { run() { other.popover.send(event); } }',
			filename: engine,
			options,
			errors: [{ messageId: 'foreignModel' }],
		},
		{
			code: directive('this._popover.send({ type: "focus-out" });'),
			filename: wrapper,
			options,
			errors: [{ messageId: 'engineEvent', data: { type: 'focus-out', model: 'BrnPopoverEvent' } }],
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
		{
			code: '@Injectable() class State { go() { this._group.send({ type: "pointer-pressed" }); } }',
			filename: wrapper,
			options,
			errors: [{ messageId: 'engineEvent', data: { type: 'pointer-pressed', model: 'BrnPopoverEvent' } }],
		},
		{
			code: 'class A { private readonly _host = { send: (event) => this._popover.send({ ...event }) }; }',
			filename: wrapper,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
		{
			code: 'class A { forward(event) { this._model.send(event); } }',
			filename: wrapper,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
		{
			code: 'class A { private readonly _host = { send: (event, extra) => this._popover.send(event) }; }',
			filename: wrapper,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
	],
});

const fixtures = path.join(__dirname, 'fixtures/true-events');
const inside = path.join(fixtures, 'libs/brain/model-next/src/lib/inside.ts');
const outside = path.join(fixtures, 'libs/brain/other-next/src/lib/outside.ts');
const fromInside = './model/model';
const fromOutside = '../../../model-next/src/lib/model/model';

function typed(from: string, decorator: string, body: string): string {
	return `import type { BrnBare, BrnClosed, BrnGeneric, BrnGenericEvent, BrnModel, BrnModelEvent } from '${from}';
declare function Directive(options: object): ClassDecorator;
declare function Injectable(): ClassDecorator;
declare const other: { model: BrnModel };
type Local = BrnGenericEvent<string>;
${decorator} class A {
	_model!: BrnModel;
	_closed!: BrnClosed;
	_generic!: BrnGeneric<string>;
	_local!: { send(event: Local): void };
	_bare!: BrnBare;
	go(event: BrnModelEvent) { ${body} }
}`;
}

const listens = '@Directive({ host: { "(click)": "go()" } })';
const quiet = '@Injectable()';

runTyped(RULE_NAME, rule, fixtures, {
	valid: [
		{ code: typed(fromOutside, listens, 'this._model.send({ type: "press" });'), filename: outside, options },
		{ code: typed(fromOutside, listens, 'this._generic.send({ type: "pressed", panel: "a" });'), filename: outside },
		{ code: typed(fromOutside, listens, 'this._generic.send({ type: "left", via: "hover" });'), filename: outside },
		{ code: typed(fromOutside, listens, 'this._local.send({ type: "left", via: "focus" });'), filename: outside },
		{ code: typed(fromInside, quiet, 'this._model.send({ type: "timer-elapsed" });'), filename: inside },
		{ code: typed(fromInside, quiet, 'this._closed.send({ type: "destroyed" });'), filename: inside },
		{ code: typed(fromInside, quiet, 'this._model.send(event);'), filename: inside },
		{ code: typed(fromInside, quiet, 'this._local.send({ type: "measured" });'), filename: inside },
	],
	invalid: [
		{
			code: typed(fromOutside, listens, 'this._model.send({ type: "timer-elapsed" });'),
			filename: outside,
			errors: [{ messageId: 'engineEvent', data: { type: 'timer-elapsed', model: 'BrnModelEvent' } }],
		},
		{
			code: typed(fromOutside, listens, 'this._closed.send({ type: "destroyed" });'),
			filename: outside,
			errors: [{ messageId: 'engineEvent', data: { type: 'destroyed', model: 'BrnClosedEvent' } }],
		},
		{
			code: typed(fromOutside, listens, 'this._generic.send({ type: "measured" });'),
			filename: outside,
			errors: [{ messageId: 'engineEvent', data: { type: 'measured', model: 'BrnGenericEvent' } }],
		},
		{
			code: typed(fromOutside, listens, 'this._local.send({ type: "measured" });'),
			filename: outside,
			errors: [{ messageId: 'engineEvent', data: { type: 'measured', model: 'BrnGenericEvent' } }],
		},
		{
			code: typed(fromOutside, quiet, 'this._model.send({ type: "press" });'),
			filename: outside,
			errors: [{ messageId: 'notAnAdapter', data: { type: 'press' } }],
		},
		{
			code: typed(fromOutside, listens, 'this._model.send(event);'),
			filename: outside,
			errors: [{ messageId: 'opaqueEvent' }],
		},
		{
			code: typed(fromInside, quiet, 'other.model.send({ type: "press" });'),
			filename: inside,
			errors: [{ messageId: 'foreignModel', data: { receiver: 'other.model' } }],
		},
		{
			code: typed(fromInside, quiet, 'this._bare.send({ type: "tick" });'),
			filename: inside,
			errors: [{ messageId: 'undeclaredContract', data: { model: 'BrnBareEvent', outside: 'BrnBareOutsideEvent' } }],
		},
		{
			code: typed(fromOutside, listens, 'this._bare.send({ type: "tick" });'),
			filename: outside,
			errors: [{ messageId: 'undeclaredContract' }],
		},
	],
});
