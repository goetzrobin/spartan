import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { SectionSubSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-sub-heading';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { Code } from '../../../../shared/code/code';
import { MainSection } from '../../../../shared/layout/main-section';
import { PageBottomNav } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '../../../../shared/layout/page-nav/page-nav';
import { SectionIntro } from '../../../../shared/layout/section-intro';
import { SectionSubHeading } from '../../../../shared/layout/section-sub-heading';
import { metaWith } from '../../../../shared/meta/meta.util';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'components.json' },
	meta: metaWith('spartan - components.json', 'Manage the spartan configuration through components.json.'),
	title: 'spartan - components.json',
};

@Component({
	selector: 'spartan-components-json',
	imports: [
		MainSection,
		SectionIntro,
		PageBottomNav,
		PageBottomNavLink,
		PageNav,
		SectionSubHeading,
		Code,
		SectionSubSubHeading,
	],

	template: `
		<section spartanMainSection>
			<spartan-section-intro name="components.json" lead="Manage the spartan configuration through components.json." />
			<p class="${hlmP}">
				Your custom configuration for the spartan CLI is stored in a file called
				<code class="${hlmCode}">components.json</code>
				and is located in the root of your workspace.
			</p>

			<p class="${hlmP}">
				<strong>Note</strong>
				: this file is only required by the spartan CLI. If you're manually copy & pasting components, you can ignore
				this file.
			</p>

			<spartan-section-sub-heading id="generation">File Generation</spartan-section-sub-heading>
			<p class="${hlmP}">
				The
				<code class="${hlmCode}">components.json</code>
				file is generated the first time you use the
				<code class="${hlmCode}">ui</code>
				command.
			</p>

			<spartan-section-sub-heading id="nx-configuration">NX Workspace Configuration</spartan-section-sub-heading>

			<spartan-code
				class="mt-3"
				language="js"
				code='
{
	"componentsPath": "libs/ui",
	"importAlias": "@spartan-ng/helm",
	"buildable": true,
	"generateAs": "library" | "entrypoint",
	"style": "nova" | "vega" | "lyra" | "maia" | "mira" | "luma",
}'
			/>

			<spartan-section-sub-heading id="ng-configuration">Angular CLI Project Configuration</spartan-section-sub-heading>

			<spartan-code
				class="mt-3"
				language="js"
				code='
{
	"componentsPath": "libs/ui",
	"importAlias": "@spartan-ng/helm",
	"style": "nova" | "vega" | "lyra" | "maia" | "mira" | "luma",
}'
			/>

			<spartan-section-sub-heading id="configuration">Configuration Flags</spartan-section-sub-heading>

			<h3 id="componentsPath" spartanH4>componentsPath</h3>

			<p class="${hlmP}">The base path where your components will be generated.</p>

			<h3 id="importAlias" spartanH4>importAlias</h3>

			<p class="${hlmP}">Specify the import path of the component e.g. &#64;spartan-ng/helm.</p>

			<h3 id="buildable" spartanH4>buildable (nx only)</h3>

			<p class="${hlmP}">Determines whether the generated library is buildable or not.</p>

			<h3 id="generateAs" spartanH4>generateAs (nx only)</h3>

			<p class="${hlmP}">Generate the components as a library or entrypoint.</p>

			<h3 id="startedOn" spartanH4>startedOn</h3>

			<p class="${hlmP}">
				Written by the CLI, not by you, when it creates components.json in a workspace that starts on 2.0 or later. It
				holds the major version, for example "2". The health check never runs its one-time rewrites of 1.x code in such
				a workspace, including rewrites added in later releases, because its code was written for 2.0. When in doubt it
				is not written: not when the installed &#64;spartan-ng/brain is 1.x or its version cannot be read, not when
				components.json already holds a record of the CLI, and not when the project holds a helm file of a 1.x release.
				It is still a guess for a 1.x workspace whose helm copies were all changed and whose brain was upgraded before
				the CLI first created components.json: remove the key there, so the health check migrates the 1.x code.
			</p>

			<h3 id="appliedMigrations" spartanH4>appliedMigrations</h3>

			<p class="${hlmP}">
				Written by the CLI, not by you. In a workspace that comes from 1.x it lists the one-time rewrites of 1.x code
				that the health check has run, so it does not rewrite code written afterwards for 2.0.
			</p>

			<h3 id="helmFiles" spartanH4>helmFiles</h3>

			<p class="${hlmP}">
				Written by the CLI. For every helm file it generated, a digest of what it wrote, so the health check can replace
				a copy you did not change with a newer helm and keep, and report, one you did. Set a file to "custom" to keep
				the CLI away from it.
			</p>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="theming" label="Theming" />
				<spartan-page-bottom-nav-link direction="previous" href="installation" label="Installation" />
			</spartan-page-bottom-nav>
		</section>

		<spartan-page-nav />
	`,
})
export default class ComponentsJsonPage {}
