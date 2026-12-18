import { RULE_NAME, rule } from '../popover-no-position-options';
import { run } from './tester';

run(RULE_NAME, rule, {
	valid: [
		'injectBrnPopover();',
		'injectBrnPopover({ sideOffset: () => 4 }, { name: "Menu" });',
		'injectBrnPopover(undefined, { overridable: ["side"] });',
		'injectBrnPopoverWithPosition({ side: () => "bottom" }, "Menu");',
		'other({ side: () => "top" });',
		'const popover = injectBrnPopover; popover({ sideOffset: () => 4 });',
		'const inject = fixed ? injectBrnPopover : other; inject();',
		'injectBrnPopover.call(this, { sideOffset: () => 4 });',
		'popover.addOverride({ options: { sideOffset: () => 4 }, overridable: "all", name: "Menu" }, element);',
		'popover.addOverride({ options: options ?? {}, overridable: "all", name: "Menu" }, element);',
		'export { injectBrnPopover, injectBrnPopoverWithPosition } from "./lib/inject-brn-popover";',
		{
			filename: '/repo/libs/brain/menu-next/src/lib/brn-menu.ts',
			code: 'injectBrnPopoverWithPosition({ side: () => "bottom" }, "Menu");',
		},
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
		{ code: 'const popover = injectBrnPopover; popover({ side });', errors: [{ messageId: 'position' }] },
		{ code: 'const a = injectBrnPopover; const b = a; b({ side });', errors: [{ messageId: 'position' }] },
		{ code: 'const popover = api.injectBrnPopover; popover({ side });', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover.call(this, { side });', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover.call(this, options);', errors: [{ messageId: 'unreadable' }] },
		{ code: 'injectBrnPopover.apply(this, [{ align }]);', errors: [{ messageId: 'position' }] },
		{ code: 'injectBrnPopover.apply(this, args);', errors: [{ messageId: 'unreadable' }] },
		{ code: '(fixed ? injectBrnPopover : other)({ side });', errors: [{ messageId: 'position' }] },
		{ code: '(maybe ?? injectBrnPopover)({ side });', errors: [{ messageId: 'position' }] },
		{
			code: 'popover.addOverride({ options: { side, align }, overridable: "all", name: "Menu" }, element);',
			errors: [{ messageId: 'position' }, { messageId: 'position' }],
		},
		{
			code: 'export { injectBrnPopover as injectMenu } from "@spartan-ng/brain/popover-next";',
			errors: [{ messageId: 'renamed' }],
		},
		{
			code: 'import { injectBrnPopover as popover } from "@spartan-ng/brain/popover-next"; export { popover };',
			errors: [{ messageId: 'renamed' }],
		},
		{
			filename: '/repo/libs/helm/menu-next/src/lib/hlm-menu.ts',
			code: 'injectBrnPopoverWithPosition({ side: () => "bottom" }, "Menu");',
			errors: [{ messageId: 'helm' }],
		},
		{
			filename: '/repo/libs/helm/menu-next/src/lib/hlm-menu.ts',
			code: 'const place = injectBrnPopoverWithPosition; place(position, "Menu");',
			errors: [{ messageId: 'helm' }],
		},
	],
});
