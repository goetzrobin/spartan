import { Project, ts } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { extractInputsOutputs, type ComponentInfo, type Member } from './executor';

/**
 * Mirrors the real workspace layout so `@spartan-ng/*` imports resolve exactly as
 * they do at runtime: every `libs/<scope>/<pkg>` gets a barrel `src/index.ts` that
 * re-exports its lib files, and a matching `paths` entry. The extractor then relies
 * on the type checker for base-class/host-directive resolution — no name registry.
 */
function buildBarrelsAndPaths(files: Record<string, string>): {
	barrels: Record<string, string>;
	paths: Record<string, string[]>;
} {
	const libFilesByPackage = new Map<string, string[]>();
	for (const filePath of Object.keys(files)) {
		const match = filePath.match(/^(libs\/[^/]+\/[^/]+)\/src\/lib\/(.+)\.ts$/);
		if (!match) continue;
		const [, packageRoot, libName] = match;
		const existing = libFilesByPackage.get(packageRoot);
		if (existing) existing.push(libName);
		else libFilesByPackage.set(packageRoot, [libName]);
	}

	const barrels: Record<string, string> = {};
	const paths: Record<string, string[]> = {};
	for (const [packageRoot, libNames] of libFilesByPackage) {
		const indexPath = `${packageRoot}/src/index.ts`;
		barrels[indexPath] = libNames.map((name) => `export * from './lib/${name}';`).join('\n');
		const alias = packageRoot.replace('libs/', '@spartan-ng/');
		paths[alias] = [indexPath];
	}
	return { barrels, paths };
}

/**
 * Runs the extractor against a set of in-memory source files and returns a flat
 * map keyed by class name for convenient assertions.
 */
function extract(files: Record<string, string>): Record<string, ComponentInfo> {
	const { barrels, paths } = buildBarrelsAndPaths(files);
	const project = new Project({
		useInMemoryFileSystem: true,
		compilerOptions: { baseUrl: '/', paths, moduleResolution: ts.ModuleResolutionKind.Bundler },
	});
	for (const [filePath, content] of Object.entries({ ...barrels, ...files })) {
		project.createSourceFile(filePath, content);
	}

	const nested = extractInputsOutputs(project, '/');

	const flat: Record<string, ComponentInfo> = {};
	for (const componentType of Object.values(nested)) {
		for (const libraryType of Object.values(componentType)) {
			for (const [className, info] of Object.entries(libraryType)) {
				flat[className] = info;
			}
		}
	}
	return flat;
}

const names = (members: Member[]) => members.map((m) => m.name);

describe('extractInputsOutputs', () => {
	describe('signal-based members', () => {
		it('extracts inputs, outputs and models with their types and defaults', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input, output, model } from '@angular/core';
					@Directive({ selector: '[brnFoo]', exportAs: 'brnFoo' })
					export class BrnFoo {
						public readonly size = input<number>(42);
						public readonly changed = output<string>();
						public readonly value = model<boolean>(false);
					}
				`,
			});

			const foo = result['BrnFoo'];
			expect(foo.selector).toBe('[brnFoo]');
			expect(foo.exportAs).toBe('brnFoo');
			expect(foo.inputs).toEqual([
				{ name: 'size', type: 'number', description: '', defaultValue: '42', required: false },
			]);
			expect(foo.outputs).toEqual([{ name: 'changed', type: 'string', description: '' }]);
			expect(foo.models).toEqual([
				{ name: 'value', type: 'boolean', description: '', defaultValue: 'false', required: false },
			]);
		});

		it('respects aliases for input, output and model options', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input, output, model } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						public readonly labelInput = input<string>('x', { alias: 'label' });
						public readonly openedChange = output<void>({ alias: 'opened' });
						public readonly checkedModel = model<boolean>(false, { alias: 'checked' });
					}
				`,
			});

			const foo = result['BrnFoo'];
			expect(names(foo.inputs)).toEqual(['label']);
			expect(names(foo.outputs)).toEqual(['opened']);
			expect(names(foo.models)).toEqual(['checked']);
		});

		it('handles input.required including its alias and marks it required', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						public readonly contentFor = input.required<string>({ alias: 'brnFoo' });
					}
				`,
			});

			expect(result['BrnFoo'].inputs).toEqual([
				{ name: 'brnFoo', type: 'string', description: '', defaultValue: null, required: true },
			]);
		});

		it('handles model.required as a distinct required model with no default', () => {
			const result = extract({
				'libs/helm/pagination/src/lib/hlm-pagination.ts': `
					import { Directive, model } from '@angular/core';
					@Directive({ selector: '[hlmPagination]' })
					export class HlmPagination {
						public readonly currentPage = model.required<number>();
						public readonly pageSize = model.required<number>({ alias: 'size' });
					}
				`,
			});

			expect(result['HlmPagination'].models).toEqual([
				{ name: 'currentPage', type: 'number', description: '', defaultValue: null, required: true },
				{ name: 'size', type: 'number', description: '', defaultValue: null, required: true },
			]);
		});

		it('keeps default values exactly as written, including string quotes and expressions', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input, signal } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						public readonly label = input<string>('dialog');
						public readonly count = input<number>(signal(5));
					}
				`,
			});

			const byName = Object.fromEntries(result['BrnFoo'].inputs.map((i) => [i.name, i.defaultValue]));
			expect(byName['label']).toBe("'dialog'");
			expect(byName['count']).toBe('signal(5)');
		});

		it('captures the JSDoc comment of a member as its description', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						/** The size of the thing. */
						public readonly size = input<number>(1);
					}
				`,
			});

			expect(result['BrnFoo'].inputs[0].description).toBe('The size of the thing.');
		});
	});

	describe('decorator-based members', () => {
		it('respects the string alias of @Input / @Output', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, Input, Output, EventEmitter } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						@Input('publicName') internalName: string;
						@Output('opened') openedEmitter = new EventEmitter<void>();
					}
				`,
			});

			expect(names(result['BrnFoo'].inputs)).toEqual(['publicName']);
			expect(names(result['BrnFoo'].outputs)).toEqual(['opened']);
			// The decorator argument is an alias, not a default value.
			expect(result['BrnFoo'].inputs[0].defaultValue).toBeNull();
		});

		it('respects the object-form alias of @Input', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, Input } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						@Input({ alias: 'publicName' }) internalName: string;
					}
				`,
			});

			expect(names(result['BrnFoo'].inputs)).toEqual(['publicName']);
		});

		it('falls back to the property name when no alias is given', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, Input } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						@Input() plain: string;
					}
				`,
			});

			expect(names(result['BrnFoo'].inputs)).toEqual(['plain']);
		});
	});

	describe('selector and exportAs', () => {
		it('leaves exportAs undefined when the decorator omits it, so it is dropped from the JSON', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						public readonly size = input<number>(1);
					}
				`,
			});

			expect(result['BrnFoo'].selector).toBe('[brnFoo]');
			expect(result['BrnFoo'].exportAs).toBeUndefined();
		});
	});

	describe('inheritance', () => {
		it('collects inputs, outputs and models across a multi-level extends chain', () => {
			const result = extract({
				'libs/brain/foo/src/lib/base.ts': `
					import { Directive, input, output, model } from '@angular/core';
					@Directive()
					export class BaseA {
						public readonly fromA = input<string>('a');
						public readonly outA = output<void>();
						public readonly modelA = model<number>(1);
					}
					@Directive()
					export class BaseB extends BaseA {
						public readonly fromB = input<string>('b');
					}
				`,
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input } from '@angular/core';
					import { BaseB } from './base';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo extends BaseB {
						public readonly fromFoo = input<string>('foo');
					}
				`,
			});

			const foo = result['BrnFoo'];
			expect(names(foo.inputs)).toEqual(['fromFoo', 'fromB', 'fromA']);
			expect(names(foo.outputs)).toEqual(['outA']);
			expect(names(foo.models)).toEqual(['modelA']);
		});

		it('resolves base classes imported via a path alias (no tsconfig)', () => {
			const result = extract({
				'libs/brain/dialog/src/lib/brn-dialog.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnDialog]' })
					export class BrnDialog {
						public readonly role = input<string>('dialog');
					}
				`,
				'libs/brain/drawer/src/lib/brn-drawer.ts': `
					import { Directive, input } from '@angular/core';
					import { BrnDialog } from '@spartan-ng/brain/dialog';
					@Directive({ selector: '[brnDrawer]' })
					export class BrnDrawer extends BrnDialog {
						public readonly direction = input<string>('bottom');
					}
				`,
			});

			expect(names(result['BrnDrawer'].inputs)).toEqual(['direction', 'role']);
		});

		it('lets a child override win over an inherited member with the same public name', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input } from '@angular/core';
					@Directive()
					export class Base {
						public readonly value = input<number>(1, { alias: 'shared' });
					}
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo extends Base {
						public readonly ownValue = input<string>('x', { alias: 'shared' });
					}
				`,
			});

			const shared = result['BrnFoo'].inputs.filter((i) => i.name === 'shared');
			expect(shared).toHaveLength(1);
			expect(shared[0].type).toBe('string');
		});
	});

	describe('host directives', () => {
		it('exposes inputs and outputs applying the declared renaming', () => {
			const result = extract({
				'libs/brain/tabs/src/lib/brn-tabs-content.ts': `
					import { Directive, input, output } from '@angular/core';
					@Directive({ selector: '[brnTabsContent]' })
					export class BrnTabsContent {
						public readonly contentFor = input.required<string>({ alias: 'brnTabsContent' });
						public readonly activated = output<void>({ alias: 'brnActivated' });
					}
				`,
				'libs/helm/tabs/src/lib/hlm-tabs-content.ts': `
					import { Directive } from '@angular/core';
					import { BrnTabsContent } from '@spartan-ng/brain/tabs';
					@Directive({
						selector: '[hlmTabsContent]',
						hostDirectives: [
							{
								directive: BrnTabsContent,
								inputs: ['brnTabsContent: hlmTabsContent'],
								outputs: ['brnActivated: hlmActivated'],
							},
						],
					})
					export class HlmTabsContent {}
				`,
			});

			expect(names(result['HlmTabsContent'].inputs)).toEqual(['hlmTabsContent']);
			expect(names(result['HlmTabsContent'].outputs)).toEqual(['hlmActivated']);
		});

		it('exposes inputs without a rename', () => {
			const result = extract({
				'libs/brain/button/src/lib/brn-button.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnBtn]' })
					export class BrnButton {
						public readonly variant = input<string>('default');
						public readonly size = input<string>('md');
					}
				`,
				'libs/helm/button/src/lib/hlm-button.ts': `
					import { Directive } from '@angular/core';
					import { BrnButton } from '@spartan-ng/brain/button';
					@Directive({
						selector: '[hlmBtn]',
						hostDirectives: [{ directive: BrnButton, inputs: ['variant', 'size'] }],
					})
					export class HlmButton {}
				`,
			});

			expect(names(result['HlmButton'].inputs)).toEqual(['variant', 'size']);
		});

		it('merges own members with host-directive members', () => {
			const result = extract({
				'libs/brain/button/src/lib/brn-button.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnBtn]' })
					export class BrnButton {
						public readonly variant = input<string>('default');
					}
				`,
				'libs/helm/sidebar/src/lib/hlm-sidebar-trigger.ts': `
					import { Directive, input } from '@angular/core';
					import { BrnButton } from '@spartan-ng/brain/button';
					@Directive({
						selector: '[hlmSidebarTrigger]',
						hostDirectives: [{ directive: BrnButton, inputs: ['variant'] }],
					})
					export class HlmSidebarTrigger {
						public readonly srOnlyText = input<string>('');
					}
				`,
			});

			expect(names(result['HlmSidebarTrigger'].inputs)).toEqual(['srOnlyText', 'variant']);
		});

		it('exposes a model binding as an input and a <name>Change output', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, model } from '@angular/core';
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo {
						public readonly value = model<number>(0);
					}
				`,
				'libs/helm/foo/src/lib/hlm-foo.ts': `
					import { Directive } from '@angular/core';
					import { BrnFoo } from '@spartan-ng/brain/foo';
					@Directive({
						selector: '[hlmFoo]',
						hostDirectives: [{ directive: BrnFoo, inputs: ['value'], outputs: ['valueChange'] }],
					})
					export class HlmFoo {}
				`,
			});

			expect(names(result['HlmFoo'].inputs)).toEqual(['value']);
			expect(names(result['HlmFoo'].outputs)).toEqual(['valueChange']);
		});

		it('exposes inputs inherited by the referenced directive', () => {
			const result = extract({
				'libs/brain/foo/src/lib/brn-foo.ts': `
					import { Directive, input } from '@angular/core';
					@Directive()
					export class BrnBase {
						public readonly inherited = input<string>('x');
					}
					@Directive({ selector: '[brnFoo]' })
					export class BrnFoo extends BrnBase {
						public readonly own = input<string>('y');
					}
				`,
				'libs/helm/foo/src/lib/hlm-foo.ts': `
					import { Directive } from '@angular/core';
					import { BrnFoo } from '@spartan-ng/brain/foo';
					@Directive({
						selector: '[hlmFoo]',
						hostDirectives: [{ directive: BrnFoo, inputs: ['own', 'inherited'] }],
					})
					export class HlmFoo {}
				`,
			});

			expect(names(result['HlmFoo'].inputs)).toEqual(['own', 'inherited']);
		});

		it('does not expose the own inputs of a bare directive reference', () => {
			const result = extract({
				'libs/brain/dialog/src/lib/brn-dialog-close.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnDialogClose]' })
					export class BrnDialogClose {
						public readonly hidden = input<boolean>(false);
					}
				`,
				'libs/helm/dialog/src/lib/hlm-dialog-close.ts': `
					import { Directive } from '@angular/core';
					import { BrnDialogClose } from '@spartan-ng/brain/dialog';
					@Directive({ selector: '[hlmDialogClose]', hostDirectives: [BrnDialogClose] })
					export class HlmDialogClose {}
				`,
			});

			// No inputs exposed, and with no other members the class is not emitted at all
			// beyond its selector.
			expect(result['HlmDialogClose'].inputs).toEqual([]);
		});

		it('keeps the own member when a host directive re-exposes the same public name', () => {
			const result = extract({
				'libs/brain/button/src/lib/brn-button.ts': `
					import { Directive, input } from '@angular/core';
					@Directive({ selector: '[brnBtn]' })
					export class BrnButton {
						public readonly variant = input<string>('brain');
					}
				`,
				'libs/helm/button/src/lib/hlm-button.ts': `
					import { Directive, input } from '@angular/core';
					import { BrnButton } from '@spartan-ng/brain/button';
					@Directive({
						selector: '[hlmBtn]',
						hostDirectives: [{ directive: BrnButton, inputs: ['variant'] }],
					})
					export class HlmButton {
						public readonly variant = input<string>('helm');
					}
				`,
			});

			// The class's own `variant` is collected first, so the host-directive copy is deduped away.
			const variants = result['HlmButton'].inputs.filter((i) => i.name === 'variant');
			expect(variants).toHaveLength(1);
			expect(variants[0].defaultValue).toBe("'helm'");
		});

		describe('nested host directives', () => {
			const control = `
				import { Directive, input, output } from '@angular/core';
				@Directive({ selector: '[brnControl]' })
				export class BrnControl {
					public readonly id = input<string | null>(null);
					public readonly value = input<string>('');
					public readonly internal = input<string>('');
					public readonly valueChange = output<string>();
				}
			`;
			const field = `
				import { Directive, input } from '@angular/core';
				import { BrnControl } from '@spartan-ng/brain/control';
				@Directive({
					selector: '[brnField]',
					hostDirectives: [
						{ directive: BrnControl, inputs: ['id', 'value: checked'], outputs: ['valueChange: checkedChange'] },
					],
				})
				export class BrnField {
					public readonly size = input<string>('default');
				}
			`;
			const helmField = (hostDirective: string, members = '') => `
				import { Directive, input } from '@angular/core';
				import { BrnField } from '@spartan-ng/brain/field';
				@Directive({ selector: '[hlmField]', hostDirectives: [${hostDirective}] })
				export class HlmField {
					${members}
				}
			`;
			const extractField = (hostDirective: string, members?: string) =>
				extract({
					'libs/brain/control/src/lib/brn-control.ts': control,
					'libs/brain/field/src/lib/brn-field.ts': field,
					'libs/helm/field/src/lib/hlm-field.ts': helmField(hostDirective, members),
				})['HlmField'];

			it('exposes what a bare reference exposes, with its aliases, but not its own inputs', () => {
				const helm = extractField('BrnField');

				expect(names(helm.inputs)).toEqual(['id', 'checked']);
				expect(names(helm.outputs)).toEqual(['checkedChange']);
				expect(helm.inputs[0].type).toBe('string | null');
			});

			it('adds what an object reference exposes after the inputs it lists', () => {
				const helm = extractField("{ directive: BrnField, inputs: ['size'] }");

				expect(names(helm.inputs)).toEqual(['size', 'id', 'checked']);
				expect(names(helm.outputs)).toEqual(['checkedChange']);
			});

			it('follows bare references through more than one level', () => {
				const result = extract({
					'libs/brain/control/src/lib/brn-control.ts': control,
					'libs/brain/field/src/lib/brn-field.ts': field,
					'libs/helm/field/src/lib/hlm-field.ts': helmField('BrnField'),
					'libs/helm/form/src/lib/hlm-form-field.ts': `
						import { Directive } from '@angular/core';
						import { HlmField } from '@spartan-ng/helm/field';
						@Directive({ selector: '[hlmFormField]', hostDirectives: [HlmField] })
						export class HlmFormField {}
					`,
				});

				expect(names(result['HlmFormField'].inputs)).toEqual(['id', 'checked']);
			});

			it('keeps the own member when a nested host directive exposes the same public name', () => {
				const helm = extractField('BrnField', "public readonly checked = input<string>('helm');");

				expect(names(helm.inputs)).toEqual(['checked', 'id']);
				expect(helm.inputs[0].defaultValue).toBe("'helm'");
			});
		});
	});

	describe('class-name collisions', () => {
		it('disambiguates the base class using the import module specifier', () => {
			const result = extract({
				'libs/brain/dialog/src/lib/base.ts': `
					import { Directive, input } from '@angular/core';
					@Directive()
					export class Base {
						public readonly fromBrain = input<string>('brain');
					}
				`,
				'libs/helm/other/src/lib/base.ts': `
					import { Directive, input } from '@angular/core';
					@Directive()
					export class Base {
						public readonly fromHelm = input<string>('helm');
					}
				`,
				'libs/brain/dialog/src/lib/brn-dialog.ts': `
					import { Directive, input } from '@angular/core';
					import { Base } from '@spartan-ng/brain/dialog';
					@Directive({ selector: '[brnDialog]' })
					export class BrnDialog extends Base {
						public readonly own = input<string>('x');
					}
				`,
			});

			// Must inherit from the brain Base, not the helm one that shares the name.
			expect(names(result['BrnDialog'].inputs)).toEqual(['own', 'fromBrain']);
		});

		it('does not resolve to a sibling package whose path is a prefix substring', () => {
			const result = extract({
				// Declared first so it wins any array-order fallback. Its path
				// ('.../brain/dialog-content/...') contains '/brain/dialog' as a substring.
				'libs/brain/dialog-content/src/lib/base.ts': `
					import { Directive, input } from '@angular/core';
					@Directive()
					export class Base {
						public readonly fromContent = input<string>('content');
					}
				`,
				'libs/brain/dialog/src/lib/base.ts': `
					import { Directive, input } from '@angular/core';
					@Directive()
					export class Base {
						public readonly fromDialog = input<string>('dialog');
					}
				`,
				'libs/brain/dialog/src/lib/brn-dialog.ts': `
					import { Directive, input } from '@angular/core';
					import { Base } from '@spartan-ng/brain/dialog';
					@Directive({ selector: '[brnDialog]' })
					export class BrnDialog extends Base {
						public readonly own = input<string>('x');
					}
				`,
			});

			// '@spartan-ng/brain/dialog' must resolve to the dialog Base, not the
			// dialog-content sibling that merely shares a path prefix.
			expect(names(result['BrnDialog'].inputs)).toEqual(['own', 'fromDialog']);
		});
	});
});
