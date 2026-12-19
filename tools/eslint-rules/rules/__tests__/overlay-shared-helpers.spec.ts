import { RULE_NAME, rule } from '../overlay-shared-helpers';
import { run } from './tester';

const options = [{ home: ['/libs/brain/core/src/'] }];
const radio = '/repo/libs/brain/radio-group-next/src/lib/brn-radio-group-dom.ts';
const core = '/repo/libs/brain/core/src/helpers/focus-stays-inside.ts';

run(RULE_NAME, rule, {
	valid: [
		{
			code: "import { brnFocusStaysInside } from '@spartan-ng/brain/core'; if (brnFocusStaysInside(host, event)) stay();",
			options,
			filename: radio,
		},
		{
			code: 'function inside(host, event) { return event.relatedTarget instanceof Node && host.contains(event.relatedTarget); }',
			options,
			filename: core,
		},
		{
			code: 'const inside = event.target instanceof Node && host.contains(event.target);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Node && host.contains(other.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Element && host.contains(event.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Node || host.contains(event.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: 'const inside = event.relatedTarget instanceof Node && this._inside(host, event.relatedTarget);',
			options,
			filename: radio,
		},
		{
			code: "import { brnAfterNextRender } from '@spartan-ng/brain/core'; brnAfterNextRender(target, then);",
			options,
			filename: radio,
		},
		{
			code: 'function rendered(target, then) { if (target.destroyRef.destroyed) return; afterNextRender({ mixedReadWrite: then }, { injector: target.injector }); }',
			options,
			filename: '/repo/libs/brain/core/src/helpers/after-next-render.ts',
		},
		{
			code: 'function rendered(target, write) { if (target.destroyRef.destroyed) return; afterNextRender({ write }, { injector: target.injector }); }',
			options,
			filename: radio,
		},
		{
			code: 'function rendered(target, then) { if (opening || target.destroyRef.destroyed) return; afterNextRender(then, { injector: target.injector }); }',
			options,
			filename: radio,
		},
		{
			code: 'function rendered(target, then) { if (target.destroyRef.destroyed) return; other(then); afterNextRender(then, { injector: target.injector }); }',
			options,
			filename: radio,
		},
		{
			code: 'function rendered(target, then) { if (target.destroyRef.destroyed) return 1; afterNextRender(then, { injector: target.injector }); }',
			options,
			filename: radio,
		},
	],
	invalid: [
		{
			code: 'function inside(host, event) { return event.relatedTarget instanceof Node && host.contains(event.relatedTarget); }',
			options,
			filename: radio,
			errors: [{ messageId: 'focusStaysInside' }],
		},
		{
			code: 'if (event.relatedTarget instanceof Node && content?.contains(event.relatedTarget)) return;',
			options,
			filename: '/repo/libs/brain/hover-card-next/src/lib/brn-hover-card-trigger.ts',
			errors: [{ messageId: 'focusStaysInside' }],
		},
		{
			code: 'const inside = open && blur.relatedTarget instanceof Node && this.host.contains(blur.relatedTarget);',
			options,
			filename: radio,
			errors: [{ messageId: 'focusStaysInside' }],
		},
		{
			code: 'function rendered(target, then) { if (target.destroyRef.destroyed) return; afterNextRender({ mixedReadWrite: then }, { injector: target.injector }); }',
			options,
			filename: '/repo/libs/brain/tabs-next/src/lib/brn-tabs-runner.ts',
			errors: [{ messageId: 'afterNextRender' }],
		},
		{
			code: 'class P { _rendered(then) { if (this._destroyRef.destroyed) { return; } afterNextRender(then, { injector: this._injector }); } }',
			options,
			filename: radio,
			errors: [{ messageId: 'afterNextRender' }],
		},
		{
			code: "switch (command.type) { case 'await': if (destroyRef.destroyed) return; afterNextRender({ mixedReadWrite: () => run() }, { injector }); return; }",
			options,
			filename: '/repo/libs/brain/checkbox-next/src/lib/brn-checkbox-indicator-program.ts',
			errors: [{ messageId: 'afterNextRender' }],
		},
	],
});
