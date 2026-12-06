import { RULE_NAME, rule } from '../overlay-no-mutable-fields';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'class A { private readonly _popover = inject(BrnPopover); }',
		'class A { public readonly open = signal(false); public readonly side = input("top"); }',
		'class A { private readonly _delay = 300; public static readonly KEYS = ["a", "b"]; }',
		'class A { private readonly _keys: ReadonlySet<string> = new Set(["Escape"]); }',
		'class A { private readonly _sides: readonly string[] = new Array("top"); }',
		'class A { private readonly _defaults = { delay: 0 }; read() { return this._defaults.delay; } }',
		'class A { private readonly _list = [1, 2]; read() { return this._list.map((n) => n + 1); } }',
		'class A { constructor(private readonly _host: Host) {} }',
		'class A { constructor(host: Host) {} run(): void {} }',
	],
	invalid: [
		{ code: 'class A { private _muted = false; }', errors: [{ messageId: 'mutableField', data: { name: '_muted' } }] },
		{ code: 'class A { private _timer: number | null = null; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { private _items: Item[] = []; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { public parent: A | null = null; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { public closeDelay = () => 0; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { static count = 0; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { #secret = 1; }', errors: [{ messageId: 'mutableField', data: { name: '#secret' } }] },
		{ code: 'class A { private _later?: string; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { accessor value = 1; }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { constructor(private _host: Host) {} }', errors: [{ messageId: 'mutableField' }] },
		{ code: 'class A { constructor(public host: Host = fallback) {} }', errors: [{ messageId: 'mutableField' }] },
		{
			code: 'class A { private readonly _timers = new Map<string, number>(); }',
			errors: [{ messageId: 'mutableContainer', data: { name: '_timers', container: 'Map' } }],
		},
		{ code: 'class A { private readonly _children = new Set<A>(); }', errors: [{ messageId: 'mutableContainer' }] },
		{
			code: 'class A { private readonly _seen = new WeakSet<object>(); }',
			errors: [{ messageId: 'mutableContainer' }],
		},
		{
			code: 'class A { private readonly _byNode = new WeakMap<object, A>(); }',
			errors: [{ messageId: 'mutableContainer' }],
		},
		{
			code: 'class A { private readonly _items = []; add(item) { this._items.push(item); } }',
			errors: [{ messageId: 'mutatedLiteral', data: { name: '_items' } }],
		},
		{
			code: 'class A { private readonly _grace = { timer: null }; arm() { this._grace.timer = 1; } }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'class A { private readonly _count = { n: 0 }; bump() { this._count.n++; } }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'class A { private readonly _map = { a: 1 }; drop() { delete this._map.a; } }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'class A { private readonly _a = [1]; } class B { private readonly _a = [1]; go() { this._a.sort(); } }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
	],
});
