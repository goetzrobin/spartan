import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { PackageInstallerTabs } from '@spartan-ng/app/app/shared/layout/package-installer-tabs';
import { PageBottomNav } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '@spartan-ng/app/app/shared/layout/page-nav/page-nav';
import { SectionIntro } from '@spartan-ng/app/app/shared/layout/section-intro';
import { SectionSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-heading';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { TabsCli } from '../../../../shared/layout/tabs-cli';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Update Guide' },
	meta: metaWith('spartan - Update Guide', 'Update brain packages and helm components safely'),
	title: 'spartan - Update Guide',
};

@Component({
	selector: 'spartan-update-guide',
	imports: [
		MainSection,
		SectionIntro,
		PageBottomNav,
		PageBottomNavLink,
		PageNav,
		SectionSubHeading,
		TabsCli,
		HlmAlertImports,
		RouterLink,
		PackageInstallerTabs,
	],
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Update Guide"
				lead="Update brain packages via npm. Update helm styles in your codebase."
			/>

			<p class="${hlmP}">
				Because spartan uses a hybrid architecture, updates work differently for brain (npm packages) and helm (code you
				own). Here's how to update each part safely.
			</p>

			<spartan-section-sub-heading id="updating-brain-and-cli">
				Updating Brain and CLI (npm packages)
			</spartan-section-sub-heading>

			<p class="${hlmP}">
				Brain and CLI packages are installed from npm. Keep them on the same version and update with:
			</p>

			<spartan-package-installer-tab class="mt-4" package="brn-update" />

			<p class="${hlmP}">
				After updating brain and cli packages, run the health check tool to automatically apply any necessary
				migrations:
			</p>

			<spartan-cli-tabs
				class="mt-4 mb-6"
				nxCode="nx g @spartan-ng/cli:healthcheck"
				ngCode="ng g @spartan-ng/cli:healthcheck"
			/>

			<p class="${hlmP}">
				The health check will update import paths, migrate deprecated APIs, and flag any breaking changes that need
				manual attention. See the
				<a routerLink="/documentation/health-checks" class="${hlmCode} underline">health checks documentation</a>
				for details.
			</p>

			<spartan-section-sub-heading id="updating-helm">Updating Helm (your components)</spartan-section-sub-heading>

			<p class="${hlmP}">Helm code lives in your repository. You own it, which means updates work differently.</p>

			<h3 class="mt-6 text-lg font-semibold" id="manual-updates">Option 1: Manual Updates (Recommended)</h3>

			<p class="${hlmP}">If you've customized your helm components, update them manually:</p>

			<ol class="my-4 ml-6 list-decimal [&>li]:mt-2">
				<li>Check the changelog for component changes</li>
				<li>Review the updated component code on GitHub</li>
				<li>Apply changes to your customized components</li>
				<li>Test your changes</li>
			</ol>

			<p class="${hlmP}">This approach preserves your customizations while incorporating new features or fixes.</p>

			<h3 class="mt-6 text-lg font-semibold" id="automated-migration">Option 2: Automated Migration</h3>

			<p class="${hlmP}">The CLI can replace helm components with the latest versions:</p>

			<spartan-cli-tabs
				class="mt-4 mb-6"
				nxCode="nx g @spartan-ng/cli:migrate-helm-libraries"
				ngCode="ng g @spartan-ng/cli:migrate-helm-libraries"
			/>

			<div hlmAlert variant="destructive" class="my-6">
				<h4 hlmAlertTitle>Warning: Customizations Will Be Lost</h4>
				<div hlmAlertDescription>
					<p>
						This command replaces your helm components with fresh copies. Any customizations you've made will be
						overwritten. Only use this if you haven't modified the components, or if you're prepared to reapply your
						changes afterward.
					</p>
				</div>
			</div>

			<spartan-section-sub-heading id="update-workflow">Recommended Update Workflow</spartan-section-sub-heading>

			<ol class="my-6 ml-6 list-decimal [&>li]:mt-2">
				<li>
					<strong>Check for updates:</strong>
					Review the
					<a href="https://github.com/spartan-ng/spartan/releases" target="_blank" class="underline">changelog</a>
					to see what's changed
				</li>
				<li>
					<strong>Update brain and cli:</strong>
					Run
					<code class="${hlmCode}">pnpm/npm/yarn/bun update &#64;spartan-ng/brain &#64;spartan-ng/cli</code>
				</li>
				<li>
					<strong>Run health checks:</strong>
					Let the CLI apply automated migrations
				</li>
				<li>
					<strong>Update helm manually:</strong>
					Review and apply changes to customized components
				</li>
				<li>
					<strong>Test:</strong>
					Run your e2e tests to verify everything works
				</li>
			</ol>

			<spartan-section-sub-heading id="breaking-changes-2">Breaking Changes in 2.0</spartan-section-sub-heading>

			<h3 class="mt-6 text-lg font-semibold" id="dialog-roots-are-directives">
				Dialog, alert dialog, sheet and drawer roots are directives
			</h3>

			<p class="${hlmP}">
				The roots of dialog, alert dialog, sheet and drawer were components that rendered an overlay element and
				projected their content. They are directives now, with selectors such as
				<code class="${hlmCode}">hlm-dialog,[hlmDialog]</code>
				so that the root can sit on an
				<code class="${hlmCode}">ng-container</code>
				and add no element to the page. Class names, inputs, outputs and exports are unchanged, and the element form
				still works.
			</p>

			<ul class="my-6 ml-6 list-disc [&>li]:mt-2">
				<li>
					<strong>Bare template refs:</strong>
					a ref without a value such as
					<code class="${hlmCode}">&lt;hlm-dialog #dialog&gt;</code>
					gave the dialog and now gives the element, which is a comment node on an
					<code class="${hlmCode}">ng-container</code>
					so name the export as in
					<code class="${hlmCode}">#dialog="hlmDialog"</code>
					and likewise with
					<code class="${hlmCode}">hlmAlertDialog</code>
					or
					<code class="${hlmCode}">hlmSheet</code>
					or
					<code class="${hlmCode}">hlmDrawer</code>
					on the other roots. The
					<code class="${hlmCode}">Helm dialog roots 2.0</code>
					health check does this for you.
				</li>
				<li>
					<strong>Overlay:</strong>
					the root applies the overlay class itself and no longer renders an
					<code class="${hlmCode}">&lt;hlm-dialog-overlay&gt;</code>
					element inside it. An empty overlay you wrote inside the root is redundant and the health check removes it.
					Selectors and tests that looked for the overlay element inside the root find nothing.
				</li>
				<li>
					<strong>Overlay class precedence:</strong>
					an overlay with a
					<code class="${hlmCode}">class</code>
					that you wrote inside the root now sets the backdrop class, over the root's own overlay. In 1.x the root's
					internal overlay won and that class was ignored.
				</li>
				<li>
					<strong>Attributes on the root:</strong>
					<code class="${hlmCode}">id</code>
					and
					<code class="${hlmCode}">role</code>
					and the
					<code class="${hlmCode}">aria-*</code>
					inputs still reach the dialog panel, but on an
					<code class="${hlmCode}">ng-container</code>
					they no longer appear on a wrapper element.
				</li>
				<li>
					<strong>Components:</strong>
					code that created a root as a component, for example with
					<code class="${hlmCode}">TestBed.createComponent(HlmDialog)</code>
					must host it in a template instead.
				</li>
				<li>
					<strong>Helm and brain together:</strong>
					regenerate the four roots with the
					<code class="${hlmCode}">ui</code>
					generator or copy the change into your own copies. Put a root on an
					<code class="${hlmCode}">ng-container</code>
					only with brain 2: earlier brain dialogs read their view container when they are created and fail server-side
					hydration there with NG0500. The same holds for the legacy
					<code class="${hlmCode}">hlmPopover</code>
					root: from brain 2 it can sit on an
					<code class="${hlmCode}">ng-container</code>
					as well.
				</li>
				<li>
					<strong>Optional:</strong>
					<code class="${hlmCode}">ng g &#64;spartan-ng/cli:migrate-root-ng-container</code>
					moves roots onto an
					<code class="${hlmCode}">ng-container</code>
					where that is safe and lists the ones it left with the reason. A root that carries
					<code class="${hlmCode}">dir</code>
					stays an element, because on an
					<code class="${hlmCode}">ng-container</code>
					the direction no longer reaches the content.
				</li>
			</ul>

			<spartan-section-sub-heading id="version-compatibility">Version Compatibility</spartan-section-sub-heading>

			<p class="${hlmP}">
				Brain and helm versions don't need to match exactly. The brain package handles behavior and accessibility, while
				helm handles styling. As long as you're using compatible versions (typically within the same major version),
				they'll work together.
			</p>

			<p class="${hlmP}">
				If you're on an older version of spartan, check the health check output for compatibility warnings.
			</p>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="mcp" label="MCP Server" />
				<spartan-page-bottom-nav-link direction="previous" href="health-checks" label="Health Checks" />
			</spartan-page-bottom-nav>
		</section>

		<spartan-page-nav />
	`,
})
export default class UpdateGuidePage {}
