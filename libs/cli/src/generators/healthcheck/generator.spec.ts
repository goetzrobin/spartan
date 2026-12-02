import { logger, readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { prompt } from 'enquirer';
import { healthcheckGenerator } from './generator';

import moduleMap from '../migrate-module-imports/import-map';

vi.mock('enquirer', () => ({
	prompt: vi.fn(),
}));

// Stub the npm registry so the version healthcheck never makes a live network call - keeps the suite
// deterministic and runnable offline (e.g. in a sandbox). Registry-contract coverage belongs in a
// separate, opt-in integration test, not here.
beforeEach(() => {
	vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ version: '9.9.9' }) }));
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('healthcheck generator', () => {
	let tree: Tree;

	beforeEach(async () => {
		tree = createTreeWithEmptyWorkspace();

		writeJson(tree, 'components.json', {
			componentsPath: 'libs/ui',
			buildable: true,
			generateAs: 'entrypoint',
			importAlias: '@spartan-ng/helm',
			style: 'vega',
		});

		writeJson(tree, 'package.json', {
			dependencies: {
				'@spartan-ng/brain': '0.0.1-alpha.300',
				'@spartan-ng/ui-checkbox-brain': '0.0.1-alpha.300',
			},
			devDependencies: {
				'@spartan-ng/cli': '0.0.1-alpha.300',
			},
		});

		// add a file with legacy imports
		tree.write(
			'libs/my-lib/src/index.ts',
			`
			import { BrnCheckbox } from '@spartan-ng/ui-checkbox-brain';
			import { hlm } from '@spartan-ng/ui-core';
			import { HlmButtonDirective } from '@spartan-ng/ui-button-helm';
		`,
		);

		// add a file with the module imports

		tree.write(
			'libs/my-lib/src/modules-legacy.component.ts',
			`
import { Component } from '@angular/core';

import { BrnAccordionModule } from '@spartan-ng/brain/accordion';
import { BrnAlertDialogModule } from '@spartan-ng/brain/alertDialog';
import { BrnAutocompleteModule } from '@spartan-ng/brain/autocomplete';
import { BrnAvatarModule } from '@spartan-ng/brain/avatar';
import { BrnButtonModule } from '@spartan-ng/brain/button';
import { BrnCalendarModule } from '@spartan-ng/brain/calendar';
import { BrnCheckboxModule } from '@spartan-ng/brain/checkbox';
import { BrnCollapsibleModule } from '@spartan-ng/brain/collapsible';
import { BrnCommandModule } from '@spartan-ng/brain/command';
import { BrnDialogModule } from '@spartan-ng/brain/dialog';
import { BrnHoverCardModule } from '@spartan-ng/brain/hoverCard';
import { BrnInputOtpModule } from '@spartan-ng/brain/inputOtp';
import { BrnLabelModule } from '@spartan-ng/brain/label';
import {
  BrnMenuItemImports,
  BrnMenuBarImports,
  BrnContextMenuImports,
  BrnMenuItemModule,
  BrnMenuModule,
  BrnMenuBarModule,
  BrnContextMenuModule
} from '@spartan-ng/brain/menu';
import { BrnPopoverModule } from '@spartan-ng/brain/popover';
import { BrnProgressModule } from '@spartan-ng/brain/progress';
import { BrnRadioGroupModule } from '@spartan-ng/brain/radioGroup';
import { BrnSelectModule } from '@spartan-ng/brain/select';
import { BrnSeparatorModule } from '@spartan-ng/brain/separator';
import { BrnSheetModule } from '@spartan-ng/brain/sheet';
import { BrnSwitchModule } from '@spartan-ng/brain/switch';
import { BrnTabsModule } from '@spartan-ng/brain/tabs';
import { BrnToggleModule } from '@spartan-ng/brain/toggle';
import {
  BrnToggleGroupModule,
  BrnToggleGroupItemModule
} from '@spartan-ng/brain/toggleGroup';
import { BrnTooltipModule } from '@spartan-ng/brain/tooltip';

// --- HLM imports ---
import { HlmAccordionModule } from '@spartan-ng/helm/accordion';
import { HlmAlertModule } from '@spartan-ng/helm/alert';
import { HlmAlertDialogModule } from '@spartan-ng/helm/alertDialog';
import { HlmAspectRatioModule } from '@spartan-ng/helm/aspectRatio';
import { HlmAutocompleteModule } from '@spartan-ng/helm/autocomplete';
import { HlmAvatarModule } from '@spartan-ng/helm/avatar';
import { HlmBadgeModule } from '@spartan-ng/helm/badge';
import { HlmBreadCrumbModule } from '@spartan-ng/helm/breadCrumb';
import { HlmButtonModule } from '@spartan-ng/helm/button';
import { HlmCalendarModule } from '@spartan-ng/helm/calendar';
import { HlmCardModule } from '@spartan-ng/helm/card';
import { HlmCarouselModule } from '@spartan-ng/helm/carousel';
import { HlmCheckboxModule } from '@spartan-ng/helm/checkbox';
import { HlmCommandModule } from '@spartan-ng/helm/command';
import { HlmDatePickerModule } from '@spartan-ng/helm/datePicker';
import { HlmDialogModule } from '@spartan-ng/helm/dialog';
import { HlmFormFieldModule } from '@spartan-ng/helm/formField';
import { HlmHoverCardModule } from '@spartan-ng/helm/hoverCard';
import { HlmIconModule } from '@spartan-ng/helm/icon';
import { HlmInputModule } from '@spartan-ng/helm/input';
import { HlmInputOtpModule } from '@spartan-ng/helm/inputOtp';
import { HlmLabelModule } from '@spartan-ng/helm/label';
import { HlmMenuModule, HlmMenuItemModule, HlmMenuBarModule } from '@spartan-ng/helm/menu';
import { HlmPaginationModule } from '@spartan-ng/helm/pagination';
import { HlmPopoverModule } from '@spartan-ng/helm/popover';
import { HlmProgressModule } from '@spartan-ng/helm/progress';
import { HlmRadioGroupModule } from '@spartan-ng/helm/radioGroup';
import { HlmScrollAreaModule } from '@spartan-ng/helm/scrollArea';
import { HlmSelectModule } from '@spartan-ng/helm/select';
import { HlmSeparatorModule } from '@spartan-ng/helm/separator';
import { HlmSheetModule } from '@spartan-ng/helm/sheet';
import { HlmSidebarModule } from '@spartan-ng/helm/sidebar';
import { HlmSkeletonModule } from '@spartan-ng/helm/skeleton';
import { HlmSliderModule } from '@spartan-ng/helm/slider';
import { HlmToasterModule } from '@spartan-ng/helm/toaster';
import { HlmSpinnerModule } from '@spartan-ng/helm/spinner';
import { HlmSwitchModule } from '@spartan-ng/helm/switch';
import { HlmTableModule } from '@spartan-ng/helm/table';
import { HlmTabsModule } from '@spartan-ng/helm/tabs';
import { HlmToggleModule } from '@spartan-ng/helm/toggle';
import { HlmToggleGroupModule } from '@spartan-ng/helm/toggleGroup';
import { HlmTooltipModule } from '@spartan-ng/helm/tooltip';

@Component({
  standalone: true,
  selector: 'app-brn-demo',
  template: \`<p>Brn + Hlm Demo Works!</p>\`,
  imports: [
    // Brn modules
    BrnAccordionModule,
    BrnAlertDialogModule,
    BrnAutocompleteModule,
    BrnAvatarModule,
    BrnButtonModule,
    BrnCalendarModule,
    BrnCheckboxModule,
    BrnCollapsibleModule,
    BrnCommandModule,
    BrnDialogModule,
    BrnHoverCardModule,
    BrnInputOtpModule,
    BrnLabelModule,
    BrnMenuItemImports,
    BrnMenuBarImports,
    BrnContextMenuImports,
    BrnMenuItemModule,
    BrnMenuModule,
    BrnMenuBarModule,
    BrnContextMenuModule,
    BrnPopoverModule,
    BrnProgressModule,
    BrnRadioGroupModule,
    BrnSelectModule,
    BrnSeparatorModule,
    BrnSheetModule,
    BrnSwitchModule,
    BrnTabsModule,
    BrnToggleModule,
    BrnToggleGroupModule,
    BrnToggleGroupItemModule,
    BrnTooltipModule,

    // Hlm modules
    HlmAccordionModule,
    HlmAlertModule,
    HlmAlertDialogModule,
    HlmAspectRatioModule,
    HlmAutocompleteModule,
    HlmAvatarModule,
    HlmBadgeModule,
    HlmBreadCrumbModule,
    HlmButtonModule,
    HlmCalendarModule,
    HlmCardModule,
    HlmCarouselModule,
    HlmCheckboxModule,
    HlmCommandModule,
    HlmDatePickerModule,
    HlmDialogModule,
    HlmFormFieldModule,
    HlmHoverCardModule,
    HlmIconModule,
    HlmInputModule,
    HlmInputOtpModule,
    HlmLabelModule,
    HlmMenuModule,
    HlmMenuItemModule,
    HlmMenuBarModule,
    HlmPaginationModule,
    HlmPopoverModule,
    HlmProgressModule,
    HlmRadioGroupModule,
    HlmScrollAreaModule,
    HlmSelectModule,
    HlmSeparatorModule,
    HlmSheetModule,
    HlmSidebarModule,
    HlmSkeletonModule,
    HlmSliderModule,
    HlmToasterModule,
    HlmSpinnerModule,
    HlmSwitchModule,
    HlmTableModule,
    HlmTabsModule,
    HlmToggleModule,
    HlmToggleGroupModule,
    HlmTooltipModule,
  ]
})
export class BrnDemoComponent {}


@NgModule({})
export class HlmButtonModule {}
		`,
		);

		// add a file with a helm icon
		tree.write(
			'libs/my-lib/src/app.component.html',
			`
			<hlm-icon />
			<hlm-scroll-area />
		`,
		);

		// add a file with legacy naming conventions
		tree.write(
			'libs/my-lib/src/legacy.component.ts',
			`			import { HlmMenuItemRadioComponent } from '@spartan-ng/helm/menu';
			import { BrnTooltipContentDirective } from '@spartan-ng/brain/tooltip';
			import { BrnSelectValueDirective } from '@spartan-ng/brain/select';
			`,
		);

		// add a file with legacy output conventions
		tree.write(
			'libs/my-lib/src/date-picker-legacy.component.ts',
			`<hlm-date-picker (changed)="onDateChange($event)"/>
		   <hlm-date-picker-multi (changed)="onDateChange($event)">;`,
		);

		// add a file with legacy output conventions
		tree.write('libs/my-lib/src/switch-legacy.component.ts', `<brn-switch (changed)="onChange($event)"/>`);

		// add a file with legacy output conventions
		tree.write('libs/my-lib/src/checkbox-legacy.component.ts', `<brn-checkbox (changed)="onChange($event)"/>`);

		// add files with renamed helm id inputs
		tree.write(
			'libs/my-lib/src/input-id-legacy.component.html',
			`
				<hlm-checkbox id="checkbox-id" />
				<hlm-switch [id]="switchId" />
				<hlm-radio bind-id="radioId" value="monthly" />
				<hlm-command-input id="command-id" />
				<input id="native-input" />
				<hlm-combobox-input id="combobox-id" />
			`,
		);

		// add a html file with legacy brain accordion trigger
		tree.write(
			'libs/my-lib/src/brn-accordion-trigger-legacy.component.html',
			`
			<div hlmAccordion>
			<div hlmAccordionItem>
					<button hlmAccordionTrigger>
						Product Information
						<ng-icon name="lucideChevronDown" hlm hlmAccIcon />
					</button>
				<hlm-accordion-content>
					<p>
						Our flagship product combines cutting-edge technology with sleek design. Built with premium materials, it
						offers unparalleled performance and reliability.
					</p>

					<p>
						Key features include advanced processing capabilities, and an intuitive user interface designed for both
						beginners and experts.
					</p>
				</hlm-accordion-content>
			</div>


			<div hlmAccordionItem>
					<button brnAccordionTrigger>
						Product Information
					</button>
					<ng-icon name="lucideChevronDown" hlm hlmAccIcon />
				<hlm-accordion-content>
					<p>
						Our flagship product combines cutting-edge technology with sleek design. Built with premium materials, it
						offers unparalleled performance and reliability.
					</p>

					<p>
						Key features include advanced processing capabilities, and an intuitive user interface designed for both
						beginners and experts.
					</p>
				</hlm-accordion-content>
			</div>
			</div>
		`,
		);

		await healthcheckGenerator(tree, { skipFormat: true, autoFix: true });
	});

	it('should update to latest dependencies', () => {
		const packageJson = readJson(tree, 'package.json');

		expect(packageJson.dependencies['@spartan-ng/brain']).not.toEqual('0.0.1-alpha.300');
		expect(packageJson.devDependencies['@spartan-ng/cli']).not.toEqual('0.0.1-alpha.300');
	});

	it('should update brain imports', () => {
		const contents = tree.read('libs/my-lib/src/index.ts', 'utf-8');

		expect(contents).not.toContain('@spartan-ng/ui-checkbox-brain');
		expect(contents).toContain('@spartan-ng/brain/checkbox');

		// check if package.json was updated
		const packageJson = readJson(tree, 'package.json');
		expect(packageJson.dependencies['@spartan-ng/ui-checkbox-brain']).toBeUndefined();
	});

	it('should update core imports', () => {
		const contents = tree.read('libs/my-lib/src/index.ts', 'utf-8');

		expect(contents).not.toContain('@spartan-ng/ui-core');
		expect(contents).toContain('@spartan-ng/brain/core');
	});

	it('should update helm imports', () => {
		const contents = tree.read('libs/my-lib/src/index.ts', 'utf-8');

		expect(contents).not.toContain('@spartan-ng/ui-button-helm');
		expect(contents).toContain('@spartan-ng/helm/button');
	});

	it('should update helm icons', () => {
		const contents = tree.read('libs/my-lib/src/app.component.html', 'utf-8');

		expect(contents).not.toContain('<hlm-icon');
		expect(contents).toContain('<ng-icon hlm');
	});

	it('should update helm scroll areas', () => {
		const contents = tree.read('libs/my-lib/src/app.component.html', 'utf-8');

		expect(contents).not.toContain('<hlm-scroll-area');
		expect(contents).toContain('<ng-scrollbar hlm');
	});

	it('should update naming conventions', () => {
		const contents = tree.read('libs/my-lib/src/legacy.component.ts', 'utf-8');

		expect(contents).toContain('HlmMenuItemRadioIndicator');
		expect(contents).not.toContain('BrnTooltipContentDirective');
		expect(contents).toContain('BrnTooltipContentTemplate');
		expect(contents).not.toContain('BrnSelectValueDirective');
		expect(contents).toContain('BrnSelectValueTemplate');
	});

	it('should update helm date-picker output conventions', () => {
		const contents = tree.read('libs/my-lib/src/date-picker-legacy.component.ts', 'utf-8');

		expect(contents).toContain('<hlm-date-picker (dateChange)="onDateChange($event)"/>');
		expect(contents).not.toContain('<hlm-date-picker (changed)="onDateChange($event)"/>');
		expect(contents).toContain('<hlm-date-picker-multi (dateChange)="onDateChange($event)">');
		expect(contents).not.toContain('<hlm-date-picker-multi (changed)="onDateChange($event)">');
	});

	it('should update brn accordion triggers', () => {
		const contents = tree.read('libs/my-lib/src/brn-accordion-trigger-legacy.component.html', 'utf-8');

		expect(contents).toContain(`<h3 class="contents"><button hlmAccordionTrigger>`);
		expect(contents).toContain(`</button></h3>`);

		expect(contents).toContain(`<h3 class="contents"><button brnAccordionTrigger>`);
		expect(contents).toContain(`</button></h3>`);
	});

	it('should update brn-switch output conventions', () => {
		const contents = tree.read('libs/my-lib/src/switch-legacy.component.ts', 'utf-8');

		expect(contents).toContain('<brn-switch (checkedChange)="onChange($event)"/>');
		expect(contents).not.toContain('<brn-switch (changed)="onChange($event)"/>');
	});

	it('should update brn-checkbox output conventions', () => {
		const contents = tree.read('libs/my-lib/src/checkbox-legacy.component.ts', 'utf-8');

		expect(contents).toContain('<brn-checkbox (checkedChange)="onChange($event)"/>');
		expect(contents).not.toContain('<brn-checkbox (changed)="onChange($event)"/>');
	});

	it('should update renamed helm id inputs', () => {
		const contents = tree.read('libs/my-lib/src/input-id-legacy.component.html', 'utf-8');

		expect(contents).toContain('<hlm-checkbox inputId="checkbox-id" />');
		expect(contents).toContain('<hlm-switch [inputId]="switchId" />');
		expect(contents).toContain('<hlm-radio bind-inputId="radioId" value="monthly" />');
		expect(contents).toContain('<hlm-command-input inputId="command-id" />');
		expect(contents).toContain('<input id="native-input" />');
		expect(contents).toContain('<hlm-combobox-input id="combobox-id" />');
	});

	it('should update module imports to const imports', () => {
		const contents = tree.read('libs/my-lib/src/modules-legacy.component.ts', 'utf-8');

		const mapping: Record<string, string> = moduleMap;
		// dynamically assert each mapping
		Object.entries(mapping).forEach(([oldModule, newImport]) => {
			const regex = new RegExp(`(?<!export\\s+class\\s+)\\b${oldModule}\\b`);
			expect(regex.test(contents)).toBe(false);
			expect(contents).toContain(newImport);
		});

		expect(contents).toContain('export class HlmButtonModule');
		expect(contents).not.toContain('export class HlmButtonImports');
		// should only import every import once in the import from
		const importStatements = contents.match(/import {([^}]+)} from '@spartan-ng\/(brain|helm)\/[^']+';/g) || [];

		const allImports = importStatements.flatMap((statement) => statement.match(/(Brn|Hlm)\w+/g) || []);

		const uniqueImports = new Set(allImports);
		expect(allImports.length).toEqual(uniqueImports.size);

		// should have only one import from everyone in the imports array inside the @Component decorator
		const componentImportsMatch = contents.match(/@Component\(\s*{[^}]*imports:\s*\[([^\]]+)\][^}]*}\s*\)/s);
		expect(componentImportsMatch).toBeTruthy();

		const componentImports = componentImportsMatch ? componentImportsMatch[1].split(',').map((s) => s.trim()) : [];

		const uniqueComponentImports = new Set(componentImports);
		expect(componentImports.length).toEqual(uniqueComponentImports.size);
	});
});

describe('healthcheck generator prompt', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();

		writeJson(tree, 'components.json', {
			componentsPath: 'libs/ui',
			buildable: true,
			generateAs: 'entrypoint',
			importAlias: '@spartan-ng/helm',
			style: 'vega',
		});

		writeJson(tree, 'package.json', {
			dependencies: { '@spartan-ng/ui-checkbox-brain': '0.0.1-alpha.300' },
		});

		// legacy brain import produces a fixable failure, which triggers the confirm prompt
		tree.write('libs/my-lib/src/index.ts', `import { BrnCheckbox } from '@spartan-ng/ui-checkbox-brain';`);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	// Regression for #906: a fixable failure must be confirmed through enquirer's confirm prompt -
	// which puts stdin in raw mode and handles Ctrl+C - instead of a bare `process.stdin` reader that
	// swallowed the interrupt and left the generator running after the shell had returned.
	it('confirms fixes via enquirer rather than reading process.stdin directly', async () => {
		vi.mocked(prompt).mockResolvedValue({ confirmed: false });
		const stdinOnce = vi.spyOn(process.stdin, 'once');

		await healthcheckGenerator(tree, { skipFormat: true });

		expect(prompt).toHaveBeenCalledWith(expect.objectContaining({ type: 'confirm', name: 'confirmed' }));
		expect(stdinOnce).not.toHaveBeenCalled();
	});

	it('skips the fix when the user declines the prompt', async () => {
		vi.mocked(prompt).mockResolvedValue({ confirmed: false });

		await healthcheckGenerator(tree, { skipFormat: true });

		expect(tree.read('libs/my-lib/src/index.ts', 'utf-8')).toContain('@spartan-ng/ui-checkbox-brain');
	});

	it('applies the fix when the user confirms the prompt', async () => {
		vi.mocked(prompt).mockResolvedValue({ confirmed: true });

		await healthcheckGenerator(tree, { skipFormat: true });

		expect(tree.read('libs/my-lib/src/index.ts', 'utf-8')).toContain('@spartan-ng/brain/checkbox');
	});
});

describe('healthcheck generator, JSON mode for agents', () => {
	const legacy = "import { BrnCheckbox } from '@spartan-ng/ui-checkbox-brain';\n";

	function workspace(): Tree {
		const tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', importAlias: '@spartan-ng/helm' });
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '9.9.9' }, devDependencies: {} });
		tree.write('libs/my-lib/src/index.ts', legacy);
		return tree;
	}

	async function run(tree: Tree, autoFix: boolean) {
		const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
		const log = vi.spyOn(logger, 'log').mockImplementation(() => undefined);
		await healthcheckGenerator(tree, { skipFormat: true, json: true, autoFix });
		const printed = info.mock.calls.map(([message]) => String(message)).at(-1) ?? '[]';
		const lines = log.mock.calls.length;
		info.mockRestore();
		log.mockRestore();
		return {
			report: JSON.parse(printed) as { name: string; status: string; fixable: boolean; fixed: boolean }[],
			lines,
		};
	}

	it('prints one JSON report, never prompts and changes nothing without autoFix', async () => {
		vi.mocked(prompt).mockClear();
		const tree = workspace();
		const { report, lines } = await run(tree, false);
		const brain = report.find((entry) => entry.name.toLowerCase().includes('brain imports'));
		expect(brain).toMatchObject({ status: 'failure', fixable: true, fixed: false });
		expect(report.every((entry) => ['success', 'failure', 'skipped'].includes(entry.status))).toBe(true);
		expect(prompt).not.toHaveBeenCalled();
		expect(lines).toBe(0);
		expect(tree.read('libs/my-lib/src/index.ts', 'utf-8')).toBe(legacy);
	});

	it('reports which checks it fixed with autoFix', async () => {
		const tree = workspace();
		const { report } = await run(tree, true);
		expect(report.find((entry) => entry.name.toLowerCase().includes('brain imports'))).toMatchObject({ fixed: true });
		expect(tree.read('libs/my-lib/src/index.ts', 'utf-8')).toContain('@spartan-ng/brain/checkbox');
	});
});
