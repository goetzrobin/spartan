import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { Code } from '@spartan-ng/app/app/shared/code/code';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { PageBottomNav } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '@spartan-ng/app/app/shared/layout/page-nav/page-nav';
import { SectionIntro } from '@spartan-ng/app/app/shared/layout/section-intro';
import { SectionSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-heading';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Configuration' },
	meta: metaWith('spartan - Configuration', 'Set the defaults of spartan components, and see which value wins.'),
	title: 'spartan - Configuration',
};

@Component({
	selector: 'spartan-configuration',
	imports: [
		Code,
		MainSection,
		SectionIntro,
		PageBottomNav,
		PageBottomNavLink,
		PageNav,
		SectionSubHeading,
		HlmTableImports,
	],
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Configuration"
				lead="Change how a spartan component behaves for one element, for one part of your app, or for the whole app."
			/>
			<p class="${hlmP}">
				<strong>
					What you set wins over a default. If you set it in more than one place, the most specific place wins: the
					element, then helm, then brain.
				</strong>
			</p>
			<spartan-section-sub-heading id="example">One example, step by step</spartan-section-sub-heading>
			<p class="${hlmP}">
				<code class="${hlmCode}">sideOffset</code>
				is the space in pixels between a popover and its trigger.
			</p>
			<p class="${hlmP}">
				<strong>1. You set nothing.</strong>
				The popover uses the default in your helm file. The space is
				<strong>4</strong>
				.
			</p>
			<spartan-code class="mt-3" [code]="_nothing" />
			<p class="${hlmP}">
				<strong>2. You set it for brain.</strong>
				A value that you set wins over a default. The space is
				<strong>8</strong>
				.
			</p>
			<spartan-code class="mt-3" [code]="_brain" />
			<p class="${hlmP}">
				<strong>3. You also set it for helm.</strong>
				Helm is more specific than brain. The space is
				<strong>12</strong>
				.
			</p>
			<spartan-code class="mt-3" [code]="_helm" />
			<p class="${hlmP}">
				<strong>4. You also set it on the element.</strong>
				The element is the most specific place. The space is
				<strong>16</strong>
				.
			</p>
			<spartan-code class="mt-3" [code]="_element" />
			<spartan-section-sub-heading id="why">Why it works this way</spartan-section-sub-heading>
			<ul class="my-4 ml-6 list-disc [&>li]:mt-2">
				<li>
					<strong>A set value wins over a default.</strong>
					You wrote it on purpose. A default is only there for the case that nobody chose a value.
				</li>
				<li>
					<strong>Helm wins over brain.</strong>
					Brain holds the behavior that all designs share. Helm is your design, so it has the last word.
				</li>
				<li>
					<strong>A config inside another config changes only what it names.</strong>
					You can change one value for one page and keep the rest.
				</li>
			</ul>
			<spartan-code class="mt-3" [code]="_nested" />
			<spartan-section-sub-heading id="which">Which one do I use?</spartan-section-sub-heading>
			<div class="my-6 w-full overflow-x-auto">
				<table hlmTable>
					<thead hlmTHead>
						<tr hlmTr>
							<th hlmTh>You want to change</th>
							<th hlmTh>Use</th>
						</tr>
					</thead>
					<tbody hlmTBody>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">one element</td>
							<td hlmTd class="whitespace-normal">
								the input, for example
								<code class="${hlmCode}">[sideOffset]="16"</code>
							</td>
						</tr>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">every popover of your design</td>
							<td hlmTd class="whitespace-normal">the defaults line in your helm file</td>
						</tr>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">one part of the app, or a value that must win over brain</td>
							<td hlmTd class="whitespace-normal"><code class="${hlmCode}">provideHlmPopoverConfig()</code></td>
						</tr>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">your own components on brain, without helm</td>
							<td hlmTd class="whitespace-normal"><code class="${hlmCode}">provideBrnPopoverConfig()</code></td>
						</tr>
					</tbody>
				</table>
			</div>
			<p class="${hlmP}">
				The defaults line is in your copy of
				<code class="${hlmCode}">hlm-popover.token.ts</code>
				:
			</p>
			<spartan-code class="mt-3" [code]="_defaults" />
			<p class="${hlmP}">
				This line is a default. If someone sets
				<code class="${hlmCode}">provideBrnPopoverConfig(&#123; sideOffset: 8 &#125;)</code>
				, the 8 wins. If your value must win, use
				<code class="${hlmCode}">provideHlmPopoverConfig()</code>
				.
			</p>
			<p class="${hlmP}">
				Other components work the same way. Each one has its own brain config, its own helm config, or both. The button
				and the pagination have only a helm config. The switch, the toggle group, the field, the separator and the
				dialog have only a brain config.
			</p>
			<spartan-section-sub-heading id="no-value">No value</spartan-section-sub-heading>
			<p class="${hlmP}">Sometimes a binding has no value yet, for example while data loads.</p>
			<p class="${hlmP}">
				<strong>
					For a true/false input,
					<code class="${hlmCode}">undefined</code>
					and
					<code class="${hlmCode}">null</code>
					both mean that the config decides.
				</strong>
				To turn something off, write
				<code class="${hlmCode}">false</code>
				.
			</p>
			<spartan-code class="mt-3" [code]="_boolean" />
			<p class="${hlmP}">
				<strong>
					For
					<code class="${hlmCode}">variant</code>
					and
					<code class="${hlmCode}">size</code>
					of the button,
					<code class="${hlmCode}">undefined</code>
					means that the config decides.
					<code class="${hlmCode}">null</code>
					means no variant class at all.
				</strong>
			</p>
			<spartan-code class="mt-3" [code]="_variant" />
			<p class="${hlmP}">
				<strong>
					For
					<code class="${hlmCode}">open</code>
					and
					<code class="${hlmCode}">checked</code>
					, no value means that the component keeps its own state.
				</strong>
				<code class="${hlmCode}">[open]="null"</code>
				does not keep a popover closed. Write
				<code class="${hlmCode}">[open]="false"</code>
				for that.
			</p>
			<spartan-section-sub-heading id="fields">Form fields</spartan-section-sub-heading>
			<p class="${hlmP}">
				When a field shows its errors follows the same idea: the input on the field wins, then the form, then the
				nearest config.
			</p>
			<spartan-code class="mt-3" [code]="_field" />
			<p class="${hlmP}">
				<strong>The form wins over a config, also if the config is closer to the field.</strong>
				Here, a section component has its own config, and a form uses the section:
			</p>
			<spartan-code class="mt-3" [code]="_section" />
			<p class="${hlmP}">
				The first field shows its errors on change, not on blur.
				<code class="${hlmCode}">validationMode</code>
				on the form is a value that you wrote on an element, and an element wins over a config. To change one field,
				write the input on that field, as on the second field.
			</p>
			<p class="${hlmP}">
				<strong>
					The nearest config also chooses between
					<code class="${hlmCode}">validationMode</code>
					and
					<code class="${hlmCode}">showErrors</code>
					.
				</strong>
				A field uses only one of them:
			</p>
			<ul class="my-4 ml-6 list-disc [&>li]:mt-2">
				<li>
					<code class="${hlmCode}">validationMode</code>
					is the short form. It sets when the field is checked and when its errors show. Use it for the three common
					cases: after a submit, on blur, or on change.
				</li>
				<li>
					<code class="${hlmCode}">showErrors</code>
					is your own rule for when errors show. The field is then checked on each change. Use it for all other cases,
					or if you used an
					<code class="${hlmCode}">ErrorStateMatcher</code>
					in 1.x.
				</li>
			</ul>
			<p class="${hlmP}">
				With Angular forms, Angular checks the field itself. Both settings then decide only when the errors show.
			</p>
			<spartan-code class="mt-3" [code]="_nearest" />
			<p class="${hlmP}">
				The rule of the whole app hides the errors while the user corrects the field. On the one page, that rule does
				not apply: the errors show on blur, and they stay when the user returns to the field.
			</p>
			<p class="${hlmP}">
				If you set both in the same config,
				<code class="${hlmCode}">showErrors</code>
				wins.
			</p>
			<spartan-section-sub-heading id="menus">Exception: menus with their own position</spartan-section-sub-heading>
			<p class="${hlmP}">
				These menus set some of their position themselves. A general popover setting does not change those parts. A
				context menu must open at the pointer, and a submenu must open beside its item.
			</p>
			<div class="my-6 w-full overflow-x-auto">
				<table hlmTable>
					<thead hlmTHead>
						<tr hlmTr>
							<th hlmTh>Menu</th>
							<th hlmTh>
								<code class="${hlmCode}">provideBrnPopoverConfig()</code>
								does not change
							</th>
							<th hlmTh>To change it, use</th>
						</tr>
					</thead>
					<tbody hlmTBody>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">Submenu</td>
							<td hlmTd class="whitespace-normal">
								<code class="${hlmCode}">side</code>
								,
								<code class="${hlmCode}">align</code>
								, both offsets,
								<code class="${hlmCode}">fallbackAxisSide</code>
							</td>
							<td hlmTd class="whitespace-normal">the inputs</td>
						</tr>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">Context menu</td>
							<td hlmTd class="whitespace-normal">
								<code class="${hlmCode}">side</code>
								,
								<code class="${hlmCode}">align</code>
								, both offsets,
								<code class="${hlmCode}">fallbackAxisSide</code>
							</td>
							<td hlmTd class="whitespace-normal">
								the inputs or
								<code class="${hlmCode}">provideHlmContextMenuConfig()</code>
							</td>
						</tr>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">Navigation menu</td>
							<td hlmTd class="whitespace-normal"><code class="${hlmCode}">side</code></td>
							<td hlmTd class="whitespace-normal">
								the input or
								<code class="${hlmCode}">provideHlmNavigationMenuConfig()</code>
							</td>
						</tr>
						<tr hlmTr>
							<td hlmTd class="whitespace-normal">Menubar menu</td>
							<td hlmTd class="whitespace-normal"><code class="${hlmCode}">side</code></td>
							<td hlmTd class="whitespace-normal">
								the input or
								<code class="${hlmCode}">provideHlmMenubarConfig()</code>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="cli" label="CLI" />
				<spartan-page-bottom-nav-link direction="previous" href="dark-mode" label="Dark Mode" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class ConfigurationPage {
	protected readonly _nothing = `<div hlmPopover>...</div>`;
	protected readonly _brain = `providers: [provideBrnPopoverConfig({ sideOffset: 8 })]`;
	protected readonly _helm = `providers: [
	provideBrnPopoverConfig({ sideOffset: 8 }),
	provideHlmPopoverConfig({ sideOffset: 12 }),
]`;
	protected readonly _element = `<div hlmPopover [sideOffset]="16">...</div>`;
	protected readonly _nested = `// app.config.ts
provideHlmPopoverConfig({ sideOffset: 12, align: 'start' })

// one page: sideOffset stays 12, align is 'end'
provideHlmPopoverConfig({ align: 'end' })`;
	protected readonly _defaults = `const HLM_POPOVER_DEFAULTS: HlmPopoverConfig = { sideOffset: 4 };`;
	protected readonly _boolean = `<!-- options() is null: the config decides -->
<div brnSeparator [decorative]="options()?.decorative"></div>

<!-- off, also if the config says true -->
<div brnSeparator [decorative]="false"></div>`;
	protected readonly _variant = `<button hlmBtn [variant]="undefined">From the config</button>
<button hlmBtn [variant]="null">No variant class</button>`;
	protected readonly _field = `<form brnForm validationMode="onChange">
	<!-- shows its errors on change -->
	<div brnField>...</div>

	<!-- shows its errors on blur -->
	<div brnField validationMode="onBlur">...</div>
</form>`;
	protected readonly _section = `@Component({
	selector: 'app-address',
	imports: [BrnFieldImports],
	providers: [provideBrnFieldConfig({ validationMode: 'onBlur' })],
	template: \`
		<!-- uses onChange from the form -->
		<div brnField>...</div>

		<!-- uses onBlur from its own input -->
		<div brnField validationMode="onBlur">...</div>
	\`,
})
export class Address {}

// in the page
<form brnForm validationMode="onChange">
	<app-address />
</form>`;
	protected readonly _nearest = `// app.config.ts: hide the errors while the user corrects the field
provideBrnFieldConfig({ showErrors: (field) => field.touched && !field.focused })

// one page: show the errors on blur
provideBrnFieldConfig({ validationMode: 'onBlur' })`;
}
