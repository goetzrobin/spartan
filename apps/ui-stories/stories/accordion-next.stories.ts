import { Component, signal } from '@angular/core';
import { type BrnAccordion } from '@spartan-ng/brain/accordion-next';
import { HlmAccordion, HlmAccordionImports } from '@spartan-ng/helm/accordion-next';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnAccordion>({
	title: 'Accordion Next',
	component: HlmAccordion,
	imports: [HlmAccordionImports, HlmButtonImports, HlmInput],
});

/** The shadcn example: one item open at a time, every panel in the DOM and hidden while closed. */
export const Default: Story<BrnAccordion> = {
	notes: {
		try: 'Press a header, then another one, then the open one again. Tab through the headers.',
		expect:
			'One panel is open at a time and slides. Tab stops on every header; the arrow keys do not move between headers.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion id="default">
				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it accessible?</hlm-accordion-trigger>
					<hlm-accordion-content>Yes. It adheres to the WAI-ARIA design pattern.</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it styled?</hlm-accordion-trigger>
					<hlm-accordion-content>
						Yes. It comes with default styles that match the other components' aesthetics.
					</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it animated?</hlm-accordion-trigger>
					<hlm-accordion-content>
						Yes. It's animated by default, but you can disable it if you prefer.
					</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

/** Several items can be open at once. */
export const Multiple: Story<BrnAccordion> = {
	notes: {
		try: 'Press each header in turn.',
		expect: 'Every panel you opened stays open until you press its header again.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion type="multiple">
				<hlm-accordion-item>
					<hlm-accordion-trigger>Can multiple panels be open?</hlm-accordion-trigger>
					<hlm-accordion-content>Yes. Set type="multiple" to allow multiple panels open.</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Does it maintain state?</hlm-accordion-trigger>
					<hlm-accordion-content>
						Yes. Each panel maintains its own open/closed state independently.
					</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it keyboard navigable?</hlm-accordion-trigger>
					<hlm-accordion-content>Yes. Tab moves between the headers, Space and Enter toggle one.</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

/** Keys typed into fields inside a panel stay in the field. */
export const WithFormInputs: Story<BrnAccordion> = {
	notes: {
		try: 'Open the first item and type into every field, including Enter, Space and the arrow keys.',
		expect: 'The item stays open and every key does what it does in that field.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Form Controls Test</hlm-accordion-trigger>
					<hlm-accordion-content>
						<div class="space-y-4 p-4">
							<div>
								<label for="name-input" class="mb-1 block text-sm font-medium">Name Input</label>
								<input id="name-input" type="text" placeholder="Type your name" hlmInput />
							</div>

							<div>
								<label for="description-textarea" class="mb-1 block text-sm font-medium">Description</label>
								<textarea id="description-textarea" placeholder="Enter description" hlmInput rows="3"></textarea>
							</div>

							<div>
								<label for="option-select" class="mb-1 block text-sm font-medium">Select Option</label>
								<select id="option-select" hlmInput>
									<option>Option One</option>
									<option>Option Two</option>
									<option>Option Three</option>
								</select>
							</div>

							<div>
								<label class="mb-1 block text-sm font-medium">Content Editable</label>
								<div
									contenteditable="true"
									class="min-h-[2rem] rounded border p-2"
									role="textbox"
									aria-multiline="true"
									aria-label="Content editable"
								>
									Edit this text
								</div>
							</div>

							<div>
								<label class="mb-1 block text-sm font-medium">ARIA Textbox</label>
								<div
									role="textbox"
									tabindex="0"
									aria-multiline="true"
									aria-label="ARIA textbox"
									class="rounded border p-2"
								>
									ARIA textbox
								</div>
							</div>

							<div>
								<label class="mb-1 block text-sm font-medium">ARIA Combobox</label>
								<div
									role="combobox"
									tabindex="0"
									aria-expanded="false"
									aria-controls="aria-listbox"
									aria-label="ARIA combobox"
									class="rounded border p-2"
								>
									ARIA combobox
								</div>
							</div>

							<div>
								<label class="mb-1 block text-sm font-medium">ARIA Listbox</label>
								<div id="aria-listbox" role="listbox" tabindex="0" aria-label="ARIA listbox" class="rounded border p-2">
									<div role="option" aria-selected="false" class="p-1">Option A</div>
									<div role="option" aria-selected="false" class="p-1">Option B</div>
								</div>
							</div>
						</div>
					</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Additional Panel</hlm-accordion-trigger>
					<hlm-accordion-content>This panel helps test navigation between triggers.</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Third Panel</hlm-accordion-trigger>
					<hlm-accordion-content>Another panel for testing the tab order.</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

export const WithTapable: Story<BrnAccordion> = {
	notes: {
		try: 'Tab through the page with both panels closed, then open one and Tab again.',
		expect: 'A button inside a closed panel is skipped. Inside an open panel it takes focus after its header.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Is the button tapable when closed?</hlm-accordion-trigger>
					<hlm-accordion-content>
						<button data-testid="not-tapable-when-closed" class="rounded bg-blue-700 px-4 py-2 text-white">
							This button should not be focusable when panel is closed
						</button>
					</hlm-accordion-content>
				</hlm-accordion-item>

				<hlm-accordion-item>
					<hlm-accordion-trigger>Is the button tapable when open?</hlm-accordion-trigger>
					<hlm-accordion-content>
						<button data-testid="tapable-when-open" class="rounded bg-green-800 px-4 py-2 text-white">
							This button should be focusable when panel is open
						</button>
					</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

@Component({
	selector: 'accordion-next-button-state-sync',
	imports: [HlmButtonImports, HlmAccordionImports],
	host: {
		class: 'max-w-lg h-[320px] flex flex-col justify-between',
	},
	template: `
		<hlm-accordion type="multiple" class="pb-4" [(value)]="_value">
			<hlm-accordion-item value="accessible">
				<hlm-accordion-trigger>Is it accessible?</hlm-accordion-trigger>
				<hlm-accordion-content>Yes. It adheres to the WAI-ARIA design pattern.</hlm-accordion-content>
			</hlm-accordion-item>

			<hlm-accordion-item value="styled">
				<hlm-accordion-trigger>Is it styled?</hlm-accordion-trigger>
				<hlm-accordion-content>
					Yes. It comes with default styles that match the other components' aesthetics.
				</hlm-accordion-content>
			</hlm-accordion-item>

			<hlm-accordion-item value="animated">
				<hlm-accordion-trigger>Is it animated?</hlm-accordion-trigger>
				<hlm-accordion-content>
					Yes. It's animated by default, but you can disable it if you prefer.
				</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
		<button hlmBtn class="w-fit" (click)="toggleThird()">Toggle Third Item</button>
	`,
})
class ButtonStateSyncStory {
	protected readonly _value = signal<readonly unknown[]>(['accessible']);
	toggleThird() {
		this._value.update((value) =>
			value.includes('animated') ? value.filter((open) => open !== 'animated') : [...value, 'animated'],
		);
	}
}

/** Opening an item from outside: the accordion's value, bound two ways with the open item values. */
export const ButtonStateSync: Story<BrnAccordion> = {
	notes: {
		try: 'Press the headers, then the button below them.',
		expect: 'The first item starts open. The button opens and closes the third item, whatever opened it last.',
	},
	imports: [ButtonStateSyncStory],
	render: () => ({
		template: `<accordion-next-button-state-sync/>`,
	}),
};

@Component({
	selector: 'accordion-next-controlled',
	imports: [HlmButtonImports, HlmAccordionImports],
	template: `
		<hlm-accordion id="controlled" type="multiple" [(value)]="_value">
			<hlm-accordion-item value="shipping">
				<hlm-accordion-trigger>Shipping</hlm-accordion-trigger>
				<hlm-accordion-content>Two to four working days.</hlm-accordion-content>
			</hlm-accordion-item>
			<hlm-accordion-item value="returns">
				<hlm-accordion-trigger>Returns</hlm-accordion-trigger>
				<hlm-accordion-content>Within thirty days.</hlm-accordion-content>
			</hlm-accordion-item>
		</hlm-accordion>
		<p id="controlled-value" class="pt-4 text-sm">Open: {{ _value().join(', ') || 'none' }}</p>
		<div class="flex gap-2 pt-2">
			<button id="controlled-all" hlmBtn variant="outline" (click)="_value.set(['shipping', 'returns'])">
				Open both
			</button>
			<button id="controlled-none" hlmBtn variant="outline" (click)="_value.set([])">Close both</button>
		</div>
	`,
})
class ControlledStory {
	protected readonly _value = signal<readonly unknown[]>(['returns']);
}

/** The Base UI way: the accordion's value is the list of open item values, bound two ways. */
export const Controlled: Story<BrnAccordion> = {
	notes: {
		try: 'Press the headers and the two buttons.',
		expect: 'The line under the accordion always names the open items, and the buttons open or close both.',
	},
	imports: [ControlledStory],
	render: () => ({
		template: `<accordion-next-controlled/>`,
	}),
};

/** The panel is removed from the DOM while it is closed, and lazy content renders once and stays. */
export const Unmounted: Story<BrnAccordion> = {
	notes: {
		try: 'Open and close both items and look at the DOM.',
		expect:
			'The first panel element exists only while its item is open. The text of the second panel appears the first time it opens and then stays in the DOM.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion id="unmounted" type="multiple">
				<hlm-accordion-item>
					<hlm-accordion-trigger>Removed while closed</hlm-accordion-trigger>
					<hlm-accordion-content *hlmAccordionPresence id="unmounted-content">
						Rendered only while open.
					</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Rendered on first open</hlm-accordion-trigger>
					<hlm-accordion-content id="lazy-content">
						<ng-template hlmAccordionContentLazy><span id="lazy-inner">Rendered once, then kept.</span></ng-template>
					</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

/** Closed panels can be found with the browser's find-in-page, which opens the item. */
export const HiddenUntilFound: Story<BrnAccordion> = {
	notes: {
		try: 'Use find-in-page (Ctrl or Cmd + F) and search for "marmalade", or add #found-match to the address.',
		expect: 'The second item opens at once, without its animation, and the match is shown.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion id="found" hiddenUntilFound>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Bread</hlm-accordion-trigger>
					<hlm-accordion-content id="found-first">Flour, water, salt and time.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Toast</hlm-accordion-trigger>
					<hlm-accordion-content id="found-content">
						<span id="found-match">Two spoons of marmalade.</span>
					</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

/** One disabled item, one disabled trigger, and an accordion that always keeps one item open. */
export const Disabled: Story<BrnAccordion> = {
	notes: {
		try: 'Press every header of both accordions.',
		expect:
			'The dimmed headers do nothing. In the second accordion the open item cannot be closed, only replaced by another one.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion id="disabled">
				<hlm-accordion-item disabled>
					<hlm-accordion-trigger>A disabled item</hlm-accordion-trigger>
					<hlm-accordion-content>Never shown.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger disabled>A disabled trigger</hlm-accordion-trigger>
					<hlm-accordion-content>Never shown.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger>An enabled item</hlm-accordion-trigger>
					<hlm-accordion-content>Shown.</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>

			<hlm-accordion id="locked" class="pt-8" [collapsible]="false" [defaultValue]="['first']">
				<hlm-accordion-item value="first">
					<hlm-accordion-trigger>Always one open</hlm-accordion-trigger>
					<hlm-accordion-content>This item closes only when the other one opens.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item value="second">
					<hlm-accordion-trigger>The other one</hlm-accordion-trigger>
					<hlm-accordion-content>And the same holds for this one.</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};

/** The 1.x keyboard: the arrow keys, Home and End move focus between the headers. Not in Base UI. */
export const ArrowKeyNavigation: Story<BrnAccordion> = {
	notes: {
		try: 'Focus a header and press ArrowDown, ArrowUp, Home and End. Then Tab through the headers.',
		expect:
			'The arrow keys move focus between the enabled headers and wrap; the disabled one is skipped. Tab still stops on every enabled header. In the second accordion ArrowRight and ArrowLeft move.',
	},
	render: () => ({
		template: /* HTML */ `
			<hlm-accordion id="arrow-keys" arrowKeyNavigation>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it accessible?</hlm-accordion-trigger>
					<hlm-accordion-content>
						<input hlmInput aria-label="Answer" value="Yes" />
					</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item disabled>
					<hlm-accordion-trigger>Is it disabled?</hlm-accordion-trigger>
					<hlm-accordion-content>Never shown.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it styled?</hlm-accordion-trigger>
					<hlm-accordion-content>Yes.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Is it animated?</hlm-accordion-trigger>
					<hlm-accordion-content>Yes.</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>

			<hlm-accordion id="arrow-keys-horizontal" class="pt-8" arrowKeyNavigation orientation="horizontal">
				<hlm-accordion-item>
					<hlm-accordion-trigger>First</hlm-accordion-trigger>
					<hlm-accordion-content>One.</hlm-accordion-content>
				</hlm-accordion-item>
				<hlm-accordion-item>
					<hlm-accordion-trigger>Second</hlm-accordion-trigger>
					<hlm-accordion-content>Two.</hlm-accordion-content>
				</hlm-accordion-item>
			</hlm-accordion>
		`,
	}),
};
