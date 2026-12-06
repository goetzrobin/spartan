import { RULE_NAME, rule } from '../overlay-no-module-state';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'const DELAY = 300; export const NAME = "popover";',
		'const KEYS: ReadonlySet<string> = new Set(["Escape", "Enter"]);',
		'export const SIDES: ReadonlyMap<string, string> = new Map([["top", "bottom"]]);',
		'const sides = ["top", "bottom"]; export function first() { return sides[0]; }',
		'export const DEFAULTS = { delay: 600 }; export function delay() { return DEFAULTS.delay; }',
		'function f() { const local = new Map(); let n = 0; return [local, n]; }',
		'class A { read() { const cache = new WeakMap(); return cache; } }',
		'const sorted = ["b", "a"]; export const copy = [...sorted].sort();',
	],
	invalid: [
		{ code: 'let count = 0;', errors: [{ messageId: 'moduleLet', data: { name: 'count', kind: 'let' } }] },
		{ code: 'export let current = null;', errors: [{ messageId: 'moduleLet' }] },
		{ code: 'var legacy = 1;', errors: [{ messageId: 'moduleLet' }] },
		{ code: 'let a = 1, b = 2;', errors: [{ messageId: 'moduleLet' }, { messageId: 'moduleLet' }] },
		{
			code: 'const TOOLTIPS = new WeakMap<object, Tooltip>();',
			errors: [{ messageId: 'moduleContainer', data: { name: 'TOOLTIPS', container: 'WeakMap' } }],
		},
		{ code: 'export const pages = new Map();', errors: [{ messageId: 'moduleContainer' }] },
		{ code: 'const seen = new WeakSet();', errors: [{ messageId: 'moduleContainer' }] },
		{ code: 'const KEYS = new Set(["Escape"]);', errors: [{ messageId: 'moduleContainer' }] },
		{ code: 'const cache = new Map() as Map<string, number>;', errors: [{ messageId: 'moduleContainer' }] },
		{ code: 'const active = signal(null);', errors: [{ messageId: 'moduleContainer' }] },
		{ code: 'const changes = new Subject<void>();', errors: [{ messageId: 'moduleContainer' }] },
		{ code: 'const stack = []; export function open(x) { stack.push(x); }', errors: [{ messageId: 'mutatedLiteral' }] },
		{
			code: 'const registry = {}; export function add(k, v) { registry[k] = v; }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'const state = { open: false }; export function set() { state.open = true; }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'const state = { n: { m: 0 } }; export function bump() { state.n.m++; }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'const state = { a: 1 }; export function drop() { delete state.a; }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
		{
			code: 'const state = { a: 1 }; export function merge(x) { Object.assign(state, x); }',
			errors: [{ messageId: 'mutatedLiteral' }],
		},
	],
});
