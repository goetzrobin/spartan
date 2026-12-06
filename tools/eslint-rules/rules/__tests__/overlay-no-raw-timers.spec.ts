import { RULE_NAME, rule } from '../overlay-no-raw-timers';
import { run } from './tester';

const runner = [{ allow: ['/popover-next/src/lib/brn-popover-runner\\.ts$'] }];

run(RULE_NAME, rule, {
	valid: [
		'type Timer = ReturnType<typeof setTimeout>;',
		'const command = { type: "start-timer", timer: "hover-open", ms: 300 };',
		'interface Host { setTimeout(ms: number): void }',
		'class A { requestAnimationFrame(): void {} }',
		{
			code: 'this._timers.set(timer, setTimeout(elapsed, command.ms)); clearTimeout(id);',
			filename: '/repo/libs/brain/popover-next/src/lib/brn-popover-runner.ts',
			options: runner,
		},
		{
			code: 'schedule(() => 0);',
			options: [{ functions: ['schedule'], allow: ['/timers\\.ts$'] }],
			filename: '/x/timers.ts',
		},
	],
	invalid: [
		{ code: 'setTimeout(() => close(), 100);', errors: [{ messageId: 'rawTimer', data: { name: 'setTimeout' } }] },
		{ code: 'clearTimeout(this._timer);', errors: [{ messageId: 'rawTimer' }] },
		{
			code: 'const id = setInterval(tick, 16); clearInterval(id);',
			errors: [{ messageId: 'rawTimer' }, { messageId: 'rawTimer' }],
		},
		{ code: 'requestAnimationFrame(() => 0);', errors: [{ messageId: 'rawTimer' }] },
		{ code: 'view.cancelAnimationFrame(frame);', errors: [{ messageId: 'rawTimer' }] },
		{ code: 'window.setTimeout(done);', errors: [{ messageId: 'rawTimer' }] },
		{ code: 'globalThis.requestAnimationFrame?.(done);', errors: [{ messageId: 'rawTimer' }] },
		{ code: 'const later = setTimeout; later(done);', errors: [{ messageId: 'rawTimer' }] },
		{ code: 'new Promise((resolve) => setTimeout(resolve, ms));', errors: [{ messageId: 'rawTimer' }] },
		{ code: 'schedule(requestAnimationFrame);', errors: [{ messageId: 'rawTimer' }] },
		{
			code: 'setTimeout(done);',
			filename: '/repo/libs/brain/tooltip-next/src/lib/brn-tooltip.ts',
			options: runner,
			errors: [{ messageId: 'rawTimer' }],
		},
		{
			code: 'queueMicrotask(done);',
			options: [{ functions: ['queueMicrotask'] }],
			errors: [{ messageId: 'rawTimer' }],
		},
	],
});
