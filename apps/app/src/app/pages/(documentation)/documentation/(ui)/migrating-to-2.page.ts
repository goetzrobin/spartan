import type { RouteMeta } from '@analogjs/router';
import { Component, computed, effect, signal, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Code } from '@spartan-ng/app/app/shared/code/code';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { PageBottomNav } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '@spartan-ng/app/app/shared/layout/page-nav/page-nav';
import { SectionIntro } from '@spartan-ng/app/app/shared/layout/section-intro';
import { SectionSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-heading';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { TabsCli } from '../../../../shared/layout/tabs-cli';
import { MIGRATION_BY, MIGRATION_PRIMITIVES, type MigrationBy } from './migrating-to-2.data';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Migrating to 2.0' },
	meta: metaWith(
		'spartan - Migrating to 2.0',
		'What changes from spartan 1.x to 2.0 for each rewritten primitive, and who makes the change',
	),
	title: 'spartan - Migrating to 2.0',
};

type Filter = MigrationBy | 'all';

const BY_LABEL: Record<MigrationBy, string> = {
	agent: 'Agent',
	script: 'Script',
	notice: 'Notice',
	nothing: 'Nothing',
};

const BY_BADGE: Record<MigrationBy, 'default' | 'secondary' | 'outline'> = {
	agent: 'default',
	script: 'secondary',
	notice: 'outline',
	nothing: 'outline',
};

const LIB_LABEL = { brain: 'brain', helm: 'helm', both: 'brain, helm' } as const;

@Component({
	selector: 'spartan-migrating-to-2',
	imports: [
		Code,
		MainSection,
		SectionIntro,
		PageBottomNav,
		PageBottomNavLink,
		PageNav,
		SectionSubHeading,
		TabsCli,
		RouterLink,
		HlmAlertImports,
		HlmBadge,
		HlmButton,
		HlmTableImports,
	],
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Migrating to 2.0"
				lead="What changes from 1.x to 2.0 for each rewritten primitive, and who makes the change."
			/>

			<div hlmAlert class="my-6">
				<h4 hlmAlertTitle>Covers the primitives rewritten so far</h4>
				<div hlmAlertDescription>
					<p>
						This page lists {{ _primitives.length }} primitives and {{ _total }} changes: {{ _names }}. A primitive is
						added when its rewrite lands, so the list grows until 2.0 is complete. A primitive that is not listed has no
						migration map yet.
					</p>
				</div>
			</div>

			<p class="${hlmP}">
				In 2.0 the primitives are rewritten to behave as Base UI's do. Every difference a 1.x user can run into is
				recorded as one row of a migration map: an input, output, method, exported name, selector, attribute or
				behaviour, what it was in 1.x and what it is in 2.0. The tables below are generated from those maps.
			</p>

			<spartan-section-sub-heading id="health-check">Run the health check</spartan-section-sub-heading>

			<p class="${hlmP}">Update the brain and CLI packages, then run the health check:</p>

			<spartan-cli-tabs
				class="mt-4 mb-6"
				nxCode="nx g @spartan-ng/cli:healthcheck"
				ngCode="ng g @spartan-ng/cli:healthcheck"
			/>

			<p class="${hlmP}">
				It reports what it finds with the file and line, and offers to apply the changes it can make itself. See the
				<a routerLink="/documentation/health-checks" class="${hlmCode} underline">health checks documentation</a>
				for its JSON output and the
				<a routerLink="/documentation/update-guide" class="${hlmCode} underline">update guide</a>
				for updating the packages.
			</p>

			<p class="${hlmP}">
				Not every map is read by a health check yet. Each primitive below says which health check reads its map, if any;
				a health check may cover only some of the rows. Where none does, the rows are still the complete list of what to
				change by hand or with a coding agent.
			</p>

			<p class="${hlmP}">
				While the rewrites land, a rewritten primitive is published next to the 1.x one under a
				<code class="${hlmCode}">-next</code>
				entry point, shown with each primitive. The entry points change when the new primitive takes over the 1.x name.
			</p>

			<p class="${hlmP}">
				Your 1.x helm copies of
				<code class="${hlmCode}">HlmInputGroupInput</code>
				and
				<code class="${hlmCode}">HlmInputGroupTextarea</code>
				do not connect to a field from
				<code class="${hlmCode}">field-next</code>
				, because they host the 1.x input and textarea.
			</p>

			<spartan-section-sub-heading id="who-acts">Who acts</spartan-section-sub-heading>

			<p class="${hlmP}">Each row says how the change gets made:</p>

			<ul class="my-4 ml-6 list-disc [&>li]:mt-2">
				<li>
					<span hlmBadge variant="default">Agent</span>
					The change needs a decision or a rewrite. The row has a written step for a person or a coding agent to follow;
					a health check that covers the row prints the step next to the file and line.
				</li>
				<li>
					<span hlmBadge variant="secondary">Script</span>
					A mechanical rewrite. A health check that covers the row makes it where the code is unambiguous and reports it
					otherwise.
				</li>
				<li>
					<span hlmBadge variant="outline">Notice</span>
					Your code compiles unchanged, but the behaviour changes on purpose to match Base UI. The note says what
					changes, so you can check whether you relied on the 1.x behaviour.
				</li>
				<li>
					<span hlmBadge variant="outline">Nothing</span>
					Existing code keeps working unchanged.
				</li>
			</ul>

			<p class="${hlmP}">
				In each table the behaviour changes that somebody has to read or act on come first, then the remaining rows in
				the order above.
			</p>

			<spartan-section-sub-heading id="defaults">Defaults for a whole app</spartan-section-sub-heading>

			<p class="${hlmP}">
				What you set wins over a default. If you set it in more than one place, the most specific place wins: the
				element, then helm, then brain. A config inside another config changes only what it names. The
				<a routerLink="/documentation/configuration" class="${hlmCode} underline">configuration page</a>
				shows this with one example, says which config to use, and explains why.
			</p>

			<p class="${hlmP}">
				To change a default in your own helm files, edit one line, for example in
				<code class="${hlmCode}">hlm-popover.token.ts</code>
				:
				<code class="${hlmCode}">{{ _helmDefaultExample }}</code>
				. For a component of your own,
				<code class="${hlmCode}">brnConfig(name, defaults)</code>
				from
				<code class="${hlmCode}">@spartan-ng/brain/core</code>
				gives you the same behavior:
				<code class="${hlmCode}">provide</code>
				makes the provider,
				<code class="${hlmCode}">inject</code>
				reads the config, and
				<code class="${hlmCode}">injectLayer</code>
				passes it on to a brain primitive.
			</p>

			<p class="${hlmP}">
				A delay that is
				<code class="${hlmCode}">null</code>
				or
				<code class="${hlmCode}">undefined</code>
				on a tooltip trigger, a hover card trigger or a navigation menu means not set, so the config applies.
			</p>

			<p class="${hlmP}">
				<code class="${hlmCode}">provideHlmDropdownMenuConfig</code>
				,
				<code class="${hlmCode}">provideHlmContextMenuConfig</code>
				and
				<code class="${hlmCode}">provideHlmMenubarConfig</code>
				do not reach submenus. The inputs of a submenu move it, and so do the submenu defaults in your own helm files.
			</p>

			<p class="${hlmP}">
				Some menus have their own position, so a general popover setting from
				<code class="${hlmCode}">provideBrnPopoverConfig</code>
				does not move them. A submenu opens beside its item, and a context menu opens at the pointer. A navigation menu
				and a menubar take only their side from their orientation; the alignment and the offsets of the general setting
				apply to them. For a context menu, a navigation menu or a menubar, its own helm config or a default in your helm
				file does win over that position.
			</p>

			<p class="${hlmP}">
				The dialog and the sheet have no helm config. Set their defaults with
				<code class="${hlmCode}">provideBrnDialogConfig</code>
				, for example for
				<code class="${hlmCode}">closeOnEscape</code>
				. A dialog that you open with the service takes them too.
			</p>

			<p class="${hlmP}">
				The options that a directive passes to
				<code class="${hlmCode}">injectBrnPopover</code>
				win over every config, and only the input wins over them. Use them for a value that your component always needs.
				Put a value that an app may change into a config instead.
			</p>

			<spartan-section-sub-heading id="element-or-ng-container">Element or ng-container</spartan-section-sub-heading>

			<p class="${hlmP}">
				Use
				<code class="${hlmCode}">&lt;ng-container hlmPopover&gt;</code>
				. It adds no element to the page.
				<code class="${hlmCode}">&lt;hlm-popover&gt;</code>
				works too, but it adds one extra element around its content. That element can change a flex or grid layout: two
				buttons in
				<code class="${hlmCode}">&lt;hlm-popover&gt;</code>
				are one flex item, so the
				<code class="${hlmCode}">gap</code>
				of the flex container does not apply between them.
			</p>

			<p class="${hlmP}">
				The same is true for the dialog, the alert dialog, the sheet and the hover card. Your 1.x templates with
				<code class="${hlmCode}">&lt;hlm-dialog&gt;</code>
				,
				<code class="${hlmCode}">&lt;hlm-alert-dialog&gt;</code>
				,
				<code class="${hlmCode}">&lt;hlm-sheet&gt;</code>
				,
				<code class="${hlmCode}">&lt;hlm-popover&gt;</code>
				and
				<code class="${hlmCode}">&lt;hlm-hover-card&gt;</code>
				keep the element that they have now.
			</p>

			<spartan-section-sub-heading id="primitives">Changes by primitive</spartan-section-sub-heading>

			<div class="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter rows by who acts">
				<button
					hlmBtn
					size="sm"
					type="button"
					[variant]="filter() === 'all' ? 'default' : 'outline'"
					[attr.aria-pressed]="filter() === 'all'"
					(click)="filter.set('all')"
				>
					All ({{ _total }})
				</button>
				@for (by of _by; track by) {
					<button
						hlmBtn
						size="sm"
						type="button"
						[variant]="filter() === by ? 'default' : 'outline'"
						[attr.aria-pressed]="filter() === by"
						(click)="filter.set(by)"
					>
						{{ _byLabel[by] }} ({{ _counts[by] }})
					</button>
				}
			</div>

			@for (primitive of _sections(); track primitive.component) {
				<h3 class="mt-10 scroll-mt-28 text-lg font-semibold" [id]="primitive.component">{{ primitive.label }}</h3>

				<p class="text-muted-foreground mt-2 text-sm">
					@if (primitive.to.brain) {
						<span class="block">
							Brain:
							@if (primitive.from.brain) {
								<code class="${hlmCode}">{{ primitive.from.brain }}</code>
								becomes
							}
							<code class="${hlmCode}">{{ primitive.to.brain }}</code>
						</span>
					}
					@if (primitive.to.helm) {
						<span class="mt-1 block">
							Helm:
							@if (primitive.from.helm) {
								<code class="${hlmCode}">{{ primitive.from.helm }}</code>
								becomes
							}
							<code class="${hlmCode}">{{ primitive.to.helm }}</code>
						</span>
					}
					<span class="mt-1 block">
						@if (primitive.healthChecks.length > 0) {
							Read by the health check
							@for (name of primitive.healthChecks; track name) {
								<span hlmBadge variant="secondary">{{ name }}</span>
							}
						} @else {
							No health check reads this map yet.
						}
					</span>
				</p>

				@if (primitive.visible.length > 0) {
					<div class="my-4 w-full overflow-x-auto rounded-lg border">
						<table hlmTable class="w-full min-w-[38rem] table-fixed">
							<thead hlmTHead>
								<tr hlmTr>
									<th hlmTh class="w-[27%]">1.x</th>
									<th hlmTh>2.0</th>
									<th hlmTh class="w-24">Who acts</th>
									<th hlmTh class="w-28">Kind</th>
								</tr>
							</thead>
							<tbody hlmTBody>
								@for (row of primitive.visible; track row.id) {
									<tr hlmTr [attr.data-by]="row.by">
										<td hlmTd class="align-top break-words whitespace-normal">
											@if (row.from !== null) {
												{{ row.from }}
											} @else {
												<span class="text-muted-foreground italic">New in 2.0</span>
											}
											@if (row.aliases) {
												<span class="text-muted-foreground mt-1 block text-xs">Helm: {{ row.aliases.join(', ') }}</span>
											}
										</td>
										<td hlmTd class="align-top break-words whitespace-normal">
											@if (row.to !== null) {
												{{ row.to }}
											} @else {
												<span class="text-muted-foreground italic">No direct counterpart</span>
											}
											@if (row.toAliases) {
												<span class="text-muted-foreground mt-1 block text-xs">
													Helm: {{ row.toAliases.join(', ') }}
												</span>
											}
											<span class="text-muted-foreground mt-2 block">{{ row.note }}</span>
											@if (row.step) {
												<span class="mt-2 block">
													<span class="font-medium">Step:</span>
													{{ row.step }}
												</span>
											}
										</td>
										<td hlmTd class="align-top">
											<span hlmBadge [variant]="_byBadge[row.by]">{{ _byLabel[row.by] }}</span>
										</td>
										<td hlmTd class="align-top whitespace-normal">
											{{ row.kind }}
											<span class="text-muted-foreground block text-xs">{{ _libLabel[row.lib] }}</span>
										</td>
									</tr>
									@if (row.example; as example) {
										<tr hlmTr [attr.data-by]="row.by">
											<td hlmTd colspan="4" class="whitespace-normal">
												<details
													class="scroll-mt-28"
													[id]="primitive.component + '-' + row.id"
													[attr.data-example]="row.id"
												>
													<summary class="cursor-pointer font-medium">Code: {{ row.from }}</summary>
													<p class="my-2">1.x</p>
													<spartan-code [code]="example.before" />
													<p class="my-2">2.0</p>
													<spartan-code [code]="example.after" />
												</details>
											</td>
										</tr>
									}
								}
							</tbody>
						</table>
					</div>
				} @else {
					<p class="text-muted-foreground my-4 text-sm">No {{ _filterLabel() }} rows.</p>
				}
			}

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="mcp" label="MCP Server" />
				<spartan-page-bottom-nav-link direction="previous" href="update-guide" label="Update Guide" />
			</spartan-page-bottom-nav>
		</section>

		<spartan-page-nav />
	`,
})
export default class MigratingTo2Page {
	protected readonly _primitives = MIGRATION_PRIMITIVES;
	protected readonly _by = MIGRATION_BY;
	protected readonly _byLabel = BY_LABEL;
	protected readonly _byBadge = BY_BADGE;
	protected readonly _libLabel = LIB_LABEL;

	protected readonly _names = MIGRATION_PRIMITIVES.map((primitive) => primitive.label).join(', ');
	protected readonly _helmDefaultExample = 'const HLM_POPOVER_DEFAULTS: HlmPopoverConfig = { sideOffset: 4 };';
	protected readonly _total = MIGRATION_PRIMITIVES.reduce((sum, primitive) => sum + primitive.rows.length, 0);
	protected readonly _counts = Object.fromEntries(
		MIGRATION_BY.map((by) => [
			by,
			MIGRATION_PRIMITIVES.reduce((sum, primitive) => sum + primitive.rows.filter((row) => row.by === by).length, 0),
		]),
	) as Record<MigrationBy, number>;

	private readonly _codes = viewChildren(Code);

	/** Which rows the tables show, by who acts. */
	public readonly filter = signal<Filter>('all');

	protected readonly _filterLabel = computed(() => {
		const filter = this.filter();
		return filter === 'all' ? '' : BY_LABEL[filter];
	});

	protected readonly _sections = computed(() => {
		const filter = this.filter();
		return MIGRATION_PRIMITIVES.map((primitive) => ({
			...primitive,
			visible: filter === 'all' ? primitive.rows : primitive.rows.filter((row) => row.by === filter),
		}));
	});

	constructor() {
		// The examples are parts, not demos: there is nothing to open in StackBlitz.
		effect(() => {
			for (const code of this._codes()) code.suppressStackblitzButton();
		});
	}
}
