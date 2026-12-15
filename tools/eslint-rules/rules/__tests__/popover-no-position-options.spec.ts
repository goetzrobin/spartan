import { RULE_NAME, rule } from '../popover-no-position-options';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'injectBrnPopover();',
		'injectBrnPopover({ sideOffset: () => 4 }, { name: "Menu" });',
		'injectBrnPopover(undefined, { overridable: ["side"] });',
		'injectBrnPopoverWithPosition({ side: () => "bottom" }, "Menu");',
		'other({ side: () => "top" });',
	],
	invalid: [
		{
			code: 'injectBrnPopover({ side: () => "top" });',
			errors: [{ messageId: 'position', data: { key: 'side' } }],
		},
		{
			code: 'injectBrnPopover({ side: () => "top", align: () => "start", sideOffset: () => 4 });',
			errors: [{ messageId: 'position' }, { messageId: 'position', data: { key: 'align' } }],
		},
		{ code: 'injectBrnPopover({ "align": () => "start" });', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover({ ["side"]: () => "top" });', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover({ side() { return "top"; } });', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover({ align });', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover({ side: () => "top" } as const);', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover({ ...options });', errors: [{ messageId: 'unreadable' }] },
		{ code: 'injectBrnPopover({ [key]: () => "top" });', errors: [{ messageId: 'unreadable' }] },
		{ code: 'injectBrnPopover(options);', errors: [{ messageId: 'unreadable' }] },
		{ code: 'injectBrnPopover(fixed ? { side } : {});', errors: [{ messageId: 'unreadable' }] },
		{
			code: 'import { injectBrnPopover as popover } from "@spartan-ng/brain/popover-next"; popover({ side });',
			errors: [{ messageId: 'position' }],
		},
		{ code: 'popoverNext.injectBrnPopover({ side });', errors: [{ messageId: 'position' }] },
	],
});
