import type { RouteMeta } from '@analogjs/router';
import { Component, computed, inject } from '@angular/core';
import { injectComponentDocs } from '@spartan-ng/app/app/core/services/component-docs';
import { PrimitiveSnippetsService } from '@spartan-ng/app/app/core/services/primitive-snippets.service';
import { CodeRtlPreview } from '@spartan-ng/app/app/shared/code/code-rtl-preview';
import { RtlHeader } from '@spartan-ng/app/app/shared/code/rtl-header';
import { InstallTabs } from '@spartan-ng/app/app/shared/layout/install-tabs';
import { SectionSubSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-sub-heading';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { Code } from '../../../../shared/code/code';
import { CodePreview } from '../../../../shared/code/code-preview';
import { MainSection } from '../../../../shared/layout/main-section';
import { PageBottomNav } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '../../../../shared/layout/page-nav/page-nav';
import { SectionIntro } from '../../../../shared/layout/section-intro';
import { SectionSubHeading } from '../../../../shared/layout/section-sub-heading';
import { Tabs } from '../../../../shared/layout/tabs';
import { UIApiDocs } from '../../../../shared/layout/ui-docs-section/ui-docs-section';
import { metaWith } from '../../../../shared/meta/meta.util';
import { SheetClosePreview } from './sheet--close.preview';
import { SheetFromDropdownPreview } from './sheet--from-dropdown.preview';
import { SheetNoClose } from './sheet--no-close.preview';
import { SheetRtl } from './sheet--rtl.preview';
import { SheetSidePreview } from './sheet--side.preview';
import { SheetSizePreview } from './sheet--size.preview';
import { SheetPreview, defaultImports, defaultSkeleton } from './sheet.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Sheet', api: 'sheet' },
	meta: metaWith(
		'spartan/ui - Sheet',
		'Extends the Dialog component to display content that complements the main content of the screen.',
	),
	title: 'spartan/ui - Sheet',
};
@Component({
	selector: 'spartan-sheet',

	imports: [
		UIApiDocs,
		MainSection,
		InstallTabs,
		Code,
		SectionIntro,
		SectionSubHeading,
		Tabs,

		CodePreview,
		PageNav,
		PageBottomNav,
		PageBottomNavLink,
		SectionSubSubHeading,
		RtlHeader,
		CodeRtlPreview,
		SheetPreview,
		SheetSidePreview,
		SheetSizePreview,
		SheetClosePreview,
		SheetNoClose,
		SheetRtl,
		SheetFromDropdownPreview,
	],
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Sheet"
				lead="Extends the Dialog component to display content that complements the main content of the screen."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-sheet-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<spartan-install-tabs primitive="sheet" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="mt-6 space-y-4">
				<spartan-code [code]="_defaultImports" />
				<spartan-code [code]="_defaultSkeleton" />
			</div>
			<p class="${hlmP}">
				The root only holds state, so it sits on an
				<code class="${hlmCode}">ng-container</code>
				and adds no element to the page. The element form
				<code class="${hlmCode}">&lt;hlm-sheet&gt;</code>
				still works; use it when you need a node to style, to query or to carry
				<code class="${hlmCode}">dir</code>
				for its content.
			</p>

			<spartan-section-sub-heading id="examples">Examples</spartan-section-sub-heading>
			<h3 id="side" spartanH4>Side</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-sheet-side-preview />
				</div>
				<spartan-code secondTab [code]="_sideCode()" />
			</spartan-tabs>

			<h3 id="no-close" spartanH4>No Close</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-sheet-no-close />
				</div>
				<spartan-code secondTab [code]="_noCloseCode()" />
			</spartan-tabs>

			<h3 id="examples__size_sheet" spartanH4>Size</h3>
			<p class="${hlmP} mb-6">
				You can adjust the size of the sheet by adding CSS classes to
				<code class="${hlmCode}">hlm-sheet-content</code>
				.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-sheet-size-preview />
				</div>
				<spartan-code secondTab [code]="_sizeCode()" />
			</spartan-tabs>

			<h3 id="examples__close_sheet" spartanH4>Close Sheet</h3>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-sheet-close-preview />
				</div>
				<spartan-code secondTab [code]="_closeCode()" />
			</spartan-tabs>

			<h3 id="examples__from_dropdown" spartanH4>Open From Dropdown</h3>
			<p class="${hlmP} mb-6">
				Declare the
				<code class="${hlmCode}">hlm-sheet</code>
				outside of the dropdown's
				<code class="${hlmCode}">ng-template</code>
				and open it from a menu item with
				<code class="${hlmCode}">sheet.open()</code>
				. Nesting the sheet inside the template destroys it when the dropdown closes, which breaks the open animation.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-sheet-from-dropdown-preview />
				</div>
				<spartan-code secondTab [code]="_fromDropdownCode()" />
			</spartan-tabs>

			<spartan-header-rtl />
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanRtlCodePreview firstTab>
					<spartan-sheet-rtl />
				</div>
				<spartan-code secondTab [code]="_rtlCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="brn-api">Brain API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="brain" />

			<spartan-section-sub-heading id="hlm-api">Helm API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="helm" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="sidebar" label="Sidebar" />
				<spartan-page-bottom-nav-link direction="previous" href="separator" label="Separator" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class LabelPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('sheet');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _sideCode = computed(() => this._snippets()['side']);
	protected readonly _noCloseCode = computed(() => this._snippets()['noClose']);
	protected readonly _closeCode = computed(() => this._snippets()['close']);
	protected readonly _sizeCode = computed(() => this._snippets()['size']);
	protected readonly _rtlCode = computed(() => this._snippets()['rtl']);
	protected readonly _fromDropdownCode = computed(() => this._snippets()['fromDropdown']);
	protected readonly _defaultSkeleton = defaultSkeleton;
	protected readonly _defaultImports = defaultImports;
}
