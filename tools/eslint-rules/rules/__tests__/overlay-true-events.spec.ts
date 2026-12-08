import path from 'node:path';
import { RULE_NAME, rule } from '../overlay-true-events';
import { run, runTyped } from './tester';

const options = [{ contracts: { BrnPopoverEvent: { home: ['/popover-next/src/lib/'] } } }];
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
const typedEngine = path.join(fixtures, 'popover-next/src/lib/engine.ts');
const typedWrapper = path.join(fixtures, 'tooltip-next/src/lib/wrapper.ts');
const typedGroup = path.join(fixtures, 'resizable-next/src/lib/group.ts');
const models = `
declare function Directive(options: object): ClassDecorator;
declare function Injectable(): ClassDecorator;
type BrnPopoverEvent = { type: 'trigger-press' } | { type: 'close-press' } | { type: 'focus-out' };
type BrnResizableEvent<P> = { type: 'pointer-pressed'; panel: P } | { type: 'measured' };
interface Popover { send(event: BrnPopoverEvent): void }
interface Group { send(event: BrnResizableEvent<string>): void }
declare const other: { group: Group };
`;

function typed(decorator: string, body: string): string {
	return `${models}\n${decorator} class A { _popover!: Popover; _group!: Group; go(event: BrnResizableEvent<string>) { ${body} } }`;
}

const listens = '@Directive({ host: { "(click)": "go()" } })';
const quiet = '@Injectable()';

runTyped(RULE_NAME, rule, fixtures, {
	valid: [
		{
			code: typed(quiet, 'this._group.send({ type: "pointer-pressed", panel: "a" });'),
			filename: typedWrapper,
			options,
		},
		{ code: typed(quiet, 'this._group.send({ type: "measured" });'), filename: typedGroup, options },
		{ code: typed(listens, 'this._popover.send({ type: "trigger-press" });'), filename: typedWrapper, options },
		{ code: typed(quiet, 'this._popover.send({ type: "focus-out" });'), filename: typedEngine, options },
		{
			code: `${models}\nclass B { _group!: Group; readonly host = { send: (event: BrnResizableEvent<string>) => this._group.send(event) }; }`,
			filename: typedGroup,
			options,
		},
	],
	invalid: [
		{
			code: typed(listens, 'this._popover.send({ type: "focus-out" });'),
			filename: typedWrapper,
			options,
			errors: [{ messageId: 'engineEvent', data: { type: 'focus-out', model: 'BrnPopoverEvent' } }],
		},
		{
			code: typed(quiet, 'this._popover.send({ type: "close-press" });'),
			filename: typedWrapper,
			options,
			errors: [{ messageId: 'notAnAdapter', data: { type: 'close-press' } }],
		},
		{
			code: typed(quiet, 'other.group.send({ type: "measured" });'),
			filename: typedGroup,
			options,
			errors: [{ messageId: 'foreignModel', data: { receiver: 'other.group' } }],
		},
		{
			code: typed(quiet, 'this._group.send(event);'),
			filename: typedGroup,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
		{
			code: typed(quiet, 'this._group.send(event);'),
			filename: typedWrapper,
			options,
			errors: [{ messageId: 'opaqueEvent' }],
		},
	],
});
