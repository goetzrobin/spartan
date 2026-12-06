import { RULE_NAME, rule } from '../overlay-no-output-veto';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'this.openChange.emit(open);',
		'const open = computed(() => this._popover.isOpen());',
		'this._clicks.subscribe(() => 0);',
		'this._popover.api.state();',
		'animation.cancel("reason");',
		'const details = { open, reason, cancel: () => undefined };',
	],
	invalid: [
		{ code: 'details.cancel();', errors: [{ messageId: 'cancel' }] },
		{ code: 'change.details?.cancel();', errors: [{ messageId: 'cancel' }] },
		{
			code: 'this._popover.openChangeDetails.subscribe((d) => { if (muted) d.cancel(); });',
			errors: [{ messageId: 'subscribe' }, { messageId: 'cancel' }],
		},
		{
			code: 'this._popover.openChange.subscribe((open) => this.openChange.emit(open));',
			errors: [{ messageId: 'subscribe', data: { output: 'openChange' } }],
		},
		{ code: 'this.popover.openChangeComplete.subscribe(done);', errors: [{ messageId: 'subscribe' }] },
		{ code: 'popover().openChange.subscribe(done);', errors: [{ messageId: 'subscribe' }] },
		{ code: 'this._menu.popover["openChange"].subscribe(done);', errors: [{ messageId: 'subscribe' }] },
		{ code: 'outputToObservable(this._popover.openChange).pipe(skip(1));', errors: [{ messageId: 'subscribe' }] },
	],
});
