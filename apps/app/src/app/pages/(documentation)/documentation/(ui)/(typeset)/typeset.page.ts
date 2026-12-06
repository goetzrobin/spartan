import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Code } from '@spartan-ng/app/app/shared/code/code';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { PageBottomNav } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '@spartan-ng/app/app/shared/layout/page-nav/page-nav';
import { SectionIntro } from '@spartan-ng/app/app/shared/layout/section-intro';
import { SectionSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-heading';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { HlmButton } from '@spartan-ng/helm/button';
import TypesetDocsPreview from './typeset.preview';
import {
	accessibilityCss,
	customThemesCss,
	darkModeCss,
	defaultsCss,
	importCss,
	inlineOverrideCode,
	oneOffOverrideCode,
	optingOutCode,
	overrideCode,
	presetCss,
	responsiveTableCode,
	streamingCss,
	twoPresetsCss,
	usageCode,
} from './typeset.snippets';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Typeset' },
	meta: metaWith(
		'spartan - Typeset',
		'A styling system for HTML and rendered markdown, from blog posts to streaming chat. One CSS file you own.',
	),
	title: 'spartan - Typeset',
};

@Component({
	selector: 'spartan-typeset-page',
	imports: [
		MainSection,
		SectionIntro,
		SectionSubHeading,
		Code,
		TypesetDocsPreview,
		HlmButton,
		RouterLink,
		PageBottomNav,
		PageBottomNavLink,
		PageNav,
	],
	template: `
		<section spartanMainSection class="gap-6">
			<spartan-section-intro
				name="Typeset"
				lead="A styling system for HTML and rendered markdown, from blog posts to streaming chat. One CSS file you own."
			/>

			<div class="typeset">
				<p>
					You render markdown and get back plain unstyled HTML: headings, paragraphs, lists, and tables. So you style
					the elements one by one: font sizes, line heights, spacing.
				</p>
				<p>
					You do it for your blog. Then you do it again for the docs. Then again for the chat app. Every time you're
					fighting the same thing: sizing and spacing.
				</p>
				<p>
					<strong>spartan/typeset</strong>
					ports
					<a href="https://ui.shadcn.com/docs/typeset" target="_blank" rel="noreferrer">shadcn/typeset</a>
					to Angular. It's one CSS file that styles everything inside a
					<code>typeset</code>
					container. The file lives in your project, so you can change it directly when you need to.
				</p>
				<p>
					A typeset is just a small preset class. You can have multiple typesets in your app, for different contexts.
				</p>

				<div class="my-6">
					<spartan-code class="not-typeset" language="css" [code]="_presetCss" />
				</div>

				<a hlmBtn size="sm" class="not-typeset mt-2 w-fit" routerLink="/typeset">Build your typeset</a>

				<spartan-section-sub-heading class="not-typeset" id="demo">Demo</spartan-section-sub-heading>
				<p>
					Everything below is plain HTML inside a single
					<code>typeset</code>
					container. No classes on the elements themselves.
				</p>
			</div>

			<div class="border-border my-6 rounded-lg border p-6">
				<spartan-typeset-docs-preview />
			</div>

			<div class="typeset">
				<spartan-section-sub-heading class="not-typeset" id="principles">Principles</spartan-section-sub-heading>
				<p>
					There is a lot to get right in type: scale ratios, tracking, kerning, optical sizing, measure, leading, the
					space above and below every element. Exposing all of it turned out to be too much. Nobody wants to set a dozen
					variables to make markdown look right.
				</p>
				<p>
					shadcn/typeset condensed it all into three controls: size, leading, and flow. Everything else, heading sizes,
					list indents, the gap under a heading, the space around a rule, derives from them. Three controls. They called
					it rhythm.
				</p>

				<spartan-section-sub-heading class="not-typeset" id="features">Features</spartan-section-sub-heading>
				<ul>
					<li>
						<strong>It fits its container.</strong>
						Put it in a chat bubble and it follows the smaller type around it. Put it in an article and it scales up
						with the page. On smaller screens, it gets a small bump for readability.
					</li>
					<li>
						<strong>It uses your theme.</strong>
						Colors, fonts, and radius come from your app. Dark mode follows the same tokens.
					</li>
					<li>
						<strong>It's easy to tune.</strong>
						Three values control the base size, line height, and space between blocks. Change them in a preset and the
						whole document follows.
					</li>
					<li>
						<strong>It works well with streaming.</strong>
						When a new block arrives, Typeset doesn't make earlier blocks switch margins, borders, or styles.
					</li>
				</ul>

				<spartan-section-sub-heading class="not-typeset" id="building-your-typeset">
					Building your typeset
				</spartan-section-sub-heading>
				<p>
					Create your typeset in the
					<a routerLink="/typeset">typeset builder</a>
					. Pick your fonts and rhythm, then preview them on docs, chat, articles, and other real content.
				</p>
				<p>
					The panel gives you the
					<code>typeset.css</code>
					file, the font setup for your project, a preset class with your choices, and the wrapper to add around your
					content.
				</p>
				<p>
					Copy
					<code>typeset.css</code>
					next to your main CSS file and import it after Tailwind:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_importCss" />
				</div>
				<p>
					Then wrap your rendered markdown with
					<code>typeset</code>
					and your preset class:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="ts" [code]="_usageCode" />
				</div>
				<p>
					<code>typeset</code>
					turns the styles on.
					<code>typeset-docs</code>
					is the preset you created in the builder.
				</p>

				<spartan-section-sub-heading class="not-typeset" id="custom-typesets">
					Custom typesets
				</spartan-section-sub-heading>
				<p>
					The file includes defaults, so you can use
					<code>typeset</code>
					by itself. Most of the reading rhythm comes from three values:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_defaultsCss" />
				</div>
				<ul>
					<li>
						<strong><code>--typeset-size</code></strong>
						sets the base text size.
						<code>1em</code>
						follows the surrounding layout. On smaller screens, Typeset bumps it up a little.
					</li>
					<li>
						<strong><code>--typeset-leading</code></strong>
						sets the space between lines.
					</li>
					<li>
						<strong><code>--typeset-flow</code></strong>
						sets the space between blocks. Headings and other elements derive their spacing from it.
					</li>
				</ul>
				<p>
					The font variables tell Typeset which families to use. Leave them alone and it follows your app. Colors and
					radius come from your theme too.
				</p>
				<p>
					Typeset doesn't set a maximum width. Your layout owns that. The Measure control in the builder adds a
					<code>max-width</code>
					to the wrapper instead of hiding it in the stylesheet.
				</p>
				<p>
					You can keep more than one preset in the same app. Here is a tighter one for chat and a roomier one for docs:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_twoPresetsCss" />
				</div>
				<div class="my-4">
					<spartan-code class="not-typeset" language="ts" [code]="_inlineOverrideCode" />
				</div>
				<p>For a one-off change, skip the preset and set a value on the container:</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="ts" [code]="_oneOffOverrideCode" />
				</div>

				<spartan-section-sub-heading class="not-typeset" id="custom-themes">Custom themes</spartan-section-sub-heading>
				<p>
					A preset can change the whole feel of the content, not just the spacing. You can give readers a serif reading
					mode, a compact UI mode, or any other style that fits your product.
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_customThemesCss" />
				</div>

				<spartan-section-sub-heading class="not-typeset" id="accessibility-and-dark-mode">
					Accessibility and dark mode
				</spartan-section-sub-heading>
				<p>For readers who prefer larger type and more space, create a roomier typeset and expose it as a setting:</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_accessibilityCss" />
				</div>
				<p>
					Dark mode already follows your theme colors. If the text feels a little tight on a dark surface, you can
					loosen the leading there:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_darkModeCss" />
				</div>

				<spartan-section-sub-heading class="not-typeset" id="responsive-table">
					Responsive table
				</spartan-section-sub-heading>
				<p>
					Tables stay real tables and wrap to fit. To scroll a wide one horizontally instead, wrap it in
					<code>typeset-scroll</code>
					:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="ts" [code]="_responsiveTableCode" />
				</div>
				<p>
					Do this in your renderer's table component or a small rehype plugin. It works for any wide block, not just
					tables.
				</p>

				<spartan-section-sub-heading class="not-typeset" id="overrides">Overrides</spartan-section-sub-heading>
				<p>
					Typeset lives in the
					<code>components</code>
					layer and uses
					<code>:where()</code>
					for its element selectors. Tailwind utilities on an element win without
					<code>!important</code>
					:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="ts" [code]="_overrideCode" />
				</div>
				<p>Plain CSS can override Typeset with a normal selector too.</p>

				<spartan-section-sub-heading class="not-typeset" id="opting-out">Opting out</spartan-section-sub-heading>
				<p>
					To keep a component out of Typeset, add
					<code>not-typeset</code>
					or
					<code>data-not-typeset</code>
					:
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="ts" [code]="_optingOutCode" />
				</div>
				<p>
					Both options cover the component and everything inside it. Another
					<code>typeset</code>
					container inside that subtree stays opted out too.
				</p>

				<spartan-section-sub-heading class="not-typeset" id="streaming">Streaming</spartan-section-sub-heading>
				<p>Typeset is written so that adding a new block does not change the styles of the blocks already on screen.</p>
				<ul>
					<li>
						No forward-looking selectors.
						<code>:last-child</code>
						,
						<code>:has()</code>
						, and
						<code>:empty</code>
						are left out of layout rules because their matches can change as content is added.
					</li>
					<li>
						Spacing flows in one direction, using
						<code>margin-block-start</code>
						only. A new block adds its own space.
					</li>
					<li>Table separators live on the cells being added, so a new row does not restyle the row above it.</li>
				</ul>
				<p>
					Text that is still streaming can grow and wrap normally. Typeset just avoids restyling the blocks that came
					before it.
				</p>
				<div class="my-4">
					<spartan-code class="not-typeset" language="css" [code]="_streamingCss" />
				</div>

				<spartan-section-sub-heading class="not-typeset" id="prior-art">Prior art</spartan-section-sub-heading>
				<p>
					The
					<code>prose</code>
					class from
					<code>&#64;tailwindcss/typography</code>
					is excellent at what it was built for: adding beautiful typographic defaults to plain HTML, including content
					rendered from Markdown or a CMS.
				</p>
				<p>
					Typeset takes a different approach with container-aware sizing, app theme tokens, presets for different
					contexts, and streaming stability. Here's where they differ:
				</p>
				<div class="my-6 overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-border border-b text-left">
								<th class="py-2 pe-4 font-medium"></th>
								<th class="py-2 pe-4 font-medium">&#64;tailwindcss/typography</th>
								<th class="py-2 font-medium">Typeset</th>
							</tr>
						</thead>
						<tbody class="text-muted-foreground">
							<tr class="border-border border-b">
								<td class="text-foreground py-2 pe-4 font-medium">Sizing</td>
								<td class="py-2 pe-4">
									Fixed
									<code class="font-mono text-xs">rem</code>
									scale,
									<code class="font-mono text-xs">prose-sm</code>
									to
									<code class="font-mono text-xs">prose-2xl</code>
								</td>
								<td class="py-2">Relative to the container, any size</td>
							</tr>
							<tr class="border-border border-b">
								<td class="text-foreground py-2 pe-4 font-medium">Dark mode</td>
								<td class="py-2 pe-4">
									<code class="font-mono text-xs">prose-invert</code>
									, a second palette
								</td>
								<td class="py-2">Your tokens flip, nothing to add</td>
							</tr>
							<tr class="border-border border-b">
								<td class="text-foreground py-2 pe-4 font-medium">Theming</td>
								<td class="py-2 pe-4">Prose color variables; scale baked in</td>
								<td class="py-2">Your theme tokens, plus font and rhythm controls</td>
							</tr>
							<tr class="border-border border-b">
								<td class="text-foreground py-2 pe-4 font-medium">Overrides</td>
								<td class="py-2 pe-4">
									<code class="font-mono text-xs">prose-a:</code>
									,
									<code class="font-mono text-xs">prose-headings:</code>
									modifier API
								</td>
								<td class="py-2">Plain utilities and CSS win</td>
							</tr>
							<tr class="border-border border-b">
								<td class="text-foreground py-2 pe-4 font-medium">Streaming</td>
								<td class="py-2 pe-4">No append-stability contract</td>
								<td class="py-2">Designed for stable appends</td>
							</tr>
							<tr>
								<td class="text-foreground py-2 pe-4 font-medium">Distribution</td>
								<td class="py-2 pe-4">npm plugin, generated CSS</td>
								<td class="py-2">One CSS file you own</td>
							</tr>
						</tbody>
					</table>
				</div>
				<p>
					Typeset borrows the two best ideas from the plugin: the zero-specificity
					<code>:where()</code>
					guard pattern, and the escape-hatch class (
					<code>not-typeset</code>
					, in the spirit of
					<code>not-prose</code>
					).
				</p>
			</div>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="figma" label="Figma" />
				<spartan-page-bottom-nav-link direction="previous" href="typography" label="Typography" />
			</spartan-page-bottom-nav>
		</section>

		<spartan-page-nav />
	`,
})
export default class TypesetPage {
	protected readonly _presetCss = presetCss;
	protected readonly _importCss = importCss;
	protected readonly _usageCode = usageCode;
	protected readonly _defaultsCss = defaultsCss;
	protected readonly _twoPresetsCss = twoPresetsCss;
	protected readonly _inlineOverrideCode = inlineOverrideCode;
	protected readonly _oneOffOverrideCode = oneOffOverrideCode;
	protected readonly _customThemesCss = customThemesCss;
	protected readonly _accessibilityCss = accessibilityCss;
	protected readonly _darkModeCss = darkModeCss;
	protected readonly _responsiveTableCode = responsiveTableCode;
	protected readonly _overrideCode = overrideCode;
	protected readonly _optingOutCode = optingOutCode;
	protected readonly _streamingCss = streamingCss;
}
