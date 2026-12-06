import { RULE_NAME, rule } from '../overlay-no-closure-state';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'function f() { let total = 0; for (const n of [1, 2]) total += n; return total; }',
		'function f() { const frame = 1; return () => frame; }',
		'function f(items) { let found = null; if (items.length) found = items[0]; return found; }',
		'let moduleLevel = 0; function f() { moduleLevel = 1; }',
	],
	invalid: [
		{
			code: 'function watch(view) { let frame = 0; return () => { frame = view.requestAnimationFrame(() => 0); }; }',
			errors: [{ messageId: 'closureState', data: { name: 'frame' } }],
		},
		{
			code: 'class A { run() { let pending = false; this.on(() => { pending = true; }); } }',
			errors: [{ messageId: 'closureState' }],
		},
		{
			code: 'function counter() { var n = 0; return function next() { n++; return n; }; }',
			errors: [{ messageId: 'closureState' }],
		},
		{
			code: 'const make = () => { let a = 1, b = 2; return () => { b = a; }; };',
			errors: [{ messageId: 'closureState', data: { name: 'b' } }],
		},
	],
});
