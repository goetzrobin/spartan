import { ChangeDetectionStrategy, Component, resource, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { type BrnAutocomplete } from '@spartan-ng/brain/autocomplete-next';
import { HlmAutocomplete, HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete-next';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { defineStories, type Story } from '../src/story';

@Component({
	selector: 'spartan-autocomplete-next-form',
	imports: [ReactiveFormsModule, HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form" class="flex w-64 flex-col gap-2">
			<div hlmAutocomplete formControlName="character">
				<input hlmAutocompleteInput aria-label="Character" placeholder="Search characters" />
				<div hlmAutocompleteContent *hlmAutocompletePortal>
					<div hlmAutocompleteEmpty>No character found.</div>
					<div hlmAutocompleteList aria-label="Characters">
						@for (character of characters; track character) {
							<div hlmAutocompleteItem [value]="character">{{ character }}</div>
						}
					</div>
				</div>
			</div>
			<output data-testid="form-value">{{ form.value.character }}</output>
			<button type="submit">Save</button>
		</form>
	`,
})
class AutocompleteNextFormStory {
	public readonly characters = ['Marty McFly', 'Doc Brown', 'Biff Tannen', 'Emmett Brown'];
	public readonly form = new FormGroup({ character: new FormControl('Marty McFly') });
}

@Component({
	selector: 'spartan-autocomplete-next-invalid',
	imports: [ReactiveFormsModule, HlmAutocompleteImports, HlmInputGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="flex w-64 flex-col gap-2">
			<div hlmAutocomplete [formControl]="character">
				<div hlmAutocompleteInputGroup>
					<input hlmAutocompleteInput aria-label="Character" placeholder="Search characters" />
					<hlm-input-group-addon align="inline-end">
						<button hlmAutocompleteClear aria-label="Clear">×</button>
					</hlm-input-group-addon>
				</div>
				<div hlmAutocompleteContent *hlmAutocompletePortal>
					<div hlmAutocompleteEmpty>No character found.</div>
					<div hlmAutocompleteList aria-label="Characters">
						<div hlmAutocompleteItem value="Marty McFly">Marty McFly</div>
						<div hlmAutocompleteItem value="Doc Brown">Doc Brown</div>
					</div>
				</div>
			</div>
			<button type="button">Next field</button>
		</div>
	`,
})
class AutocompleteNextInvalidStory {
	public readonly character = new FormControl('', { nonNullable: true, validators: [Validators.required] });
}

@Component({
	selector: 'spartan-autocomplete-next-async',
	imports: [HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete class="w-64" [(value)]="search">
			<input hlmAutocompleteInput aria-label="Search" placeholder="Search" />
			<div hlmAutocompleteContent *hlmAutocompletePortal>
				@if (options.isLoading()) {
					<div role="status" class="px-2 py-1.5 text-sm">Loading…</div>
				}
				<div hlmAutocompleteList aria-label="Results">
					@for (option of options.value(); track option) {
						<div hlmAutocompleteItem [value]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class AutocompleteNextAsyncStory {
	public readonly search = signal('');
	public readonly options = resource({
		defaultValue: [],
		params: () => ({ search: this.search() }),
		loader: ({ params }) =>
			params.search === ''
				? Promise.resolve([])
				: new Promise<string[]>((resolve) => {
						setTimeout(() => resolve(Array.from({ length: 5 }, (_, i) => `${params.search}-${i + 1}`)), 500);
					}),
	});
}

export default defineStories<BrnAutocomplete>({
	title: 'Autocomplete Next',
	component: HlmAutocomplete,
	imports: [HlmAutocompleteImports, HlmInputGroupImports],
});

/** An autocomplete that filters its list while typing. */
export const Default: Story<BrnAutocomplete> = {
	notes: {
		try: 'Type "an", move with the arrow keys and press Enter.',
		expect:
			'The list filters while typing, the highlighted item follows the arrow keys, and Enter fills the input with the item and closes the list.',
	},
	render: () => ({
		template: `
    <div hlmAutocomplete class='w-64'>
      <div hlmAutocompleteInputGroup>
        <input hlmAutocompleteInput id='fruit' aria-label='Fruit' placeholder='Search fruits' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmAutocompleteClear id='fruit-clear' aria-label='Clear'>×</button>
        </hlm-input-group-addon>
      </div>
      <div hlmAutocompleteContent *hlmAutocompletePortal>
        <div hlmAutocompleteEmpty>No fruit found.</div>
        <div hlmAutocompleteList aria-label='Fruits'>
          <div hlmAutocompleteItem value='Apple'>Apple</div>
          <div hlmAutocompleteItem value='Banana'>Banana</div>
          <div hlmAutocompleteItem value='Mango'>Mango</div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** A trigger in the input group opens the list; the clear button takes its place while the input has text. */
export const WithTrigger: Story<BrnAutocomplete> = {
	notes: {
		try: 'Press the arrow button, pick "Banana", then press the clear button.',
		expect:
			'The arrow button opens the list under the whole input group. With text in the input the clear button stands in its place, and after a clear the arrow button is back.',
	},
	render: () => ({
		template: `
    <div hlmAutocomplete class='w-64'>
      <div hlmAutocompleteInputGroup>
        <input hlmAutocompleteInput id='fruit' aria-label='Fruit' placeholder='Search fruits' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmAutocompleteTrigger id='fruit-open' aria-label='Open fruits'>▾</button>
          <button hlmAutocompleteClear id='fruit-clear' aria-label='Clear'>×</button>
        </hlm-input-group-addon>
      </div>
      <div hlmAutocompleteContent *hlmAutocompletePortal>
        <div hlmAutocompleteEmpty>No fruit found.</div>
        <div hlmAutocompleteList aria-label='Fruits'>
          <div hlmAutocompleteItem value='Apple'>Apple</div>
          <div hlmAutocompleteItem value='Banana'>Banana</div>
          <div hlmAutocompleteItem value='Mango'>Mango</div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** Inline completion: the highlighted item is shown in the input until the next edit. */
export const InlineCompletion: Story<BrnAutocomplete> = {
	notes: {
		try: 'Type "a" and press ArrowDown twice.',
		expect:
			'The list stays filtered by "a" while the input shows the highlighted item. Typing again edits the shown text.',
	},
	render: () => ({
		template: `
    <div hlmAutocomplete mode='both' class='w-64'>
      <input hlmAutocompleteInput id='city' aria-label='City' placeholder='Search cities' />
      <div hlmAutocompleteContent *hlmAutocompletePortal>
        <div hlmAutocompleteEmpty>No city found.</div>
        <div hlmAutocompleteList aria-label='Cities'>
          <div hlmAutocompleteItem value='Amsterdam'>Amsterdam</div>
          <div hlmAutocompleteItem value='Athens'>Athens</div>
          <div hlmAutocompleteItem value='Berlin'>Berlin</div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** Inline list: the list is part of the page, with no popup, and the input stays expanded. */
export const InlineList: Story<BrnAutocomplete> = {
	notes: {
		try: 'Type "a", then press ArrowDown.',
		expect: 'The list is always visible below the input and filters as you type. Escape does not hide it.',
	},
	render: () => ({
		template: `
    <div hlmAutocomplete inline class='w-64 rounded-md border'>
      <input hlmAutocompleteInput id='inline-city' aria-label='City' placeholder='Search cities' />
      <div hlmAutocompleteEmpty>No city found.</div>
      <div hlmAutocompleteList aria-label='Cities' class='max-h-72 p-1'>
        <div hlmAutocompleteItem value='Amsterdam'>Amsterdam</div>
        <div hlmAutocompleteItem value='Athens'>Athens</div>
        <div hlmAutocompleteItem value='Berlin'>Berlin</div>
      </div>
    </div>
       `,
	}),
};

/** A required autocomplete in a group: its box turns red once the field was left empty. */
export const Invalid: Story<BrnAutocomplete> = {
	notes: {
		try: 'Tab into the input and out again, then pick a character.',
		expect: 'The box turns red when the input is left empty, with one red border, and loses it after the pick.',
	},
	render: () => ({
		template: '<spartan-autocomplete-next-invalid />',
	}),
	imports: [AutocompleteNextInvalidStory],
};

/** Inside a reactive form: the picked item becomes the value of the form control. */
export const InAForm: Story<BrnAutocomplete> = {
	notes: {
		try: 'Clear the input, type "Doc" and click "Doc Brown". Type again and press Tab.',
		expect:
			'The input shows "Doc Brown" and the form value below it follows. Tab moves on to Save and closes the list without picking.',
	},
	render: () => ({
		template: '<spartan-autocomplete-next-form />',
	}),
	imports: [AutocompleteNextFormStory],
};

/** Items loaded after typing: a status shows while the request runs. */
export const Async: Story<BrnAutocomplete> = {
	notes: {
		try: 'Type "test".',
		expect: 'A loading status shows for a moment, then the list shows the five loaded results.',
	},
	render: () => ({
		template: '<spartan-autocomplete-next-async />',
	}),
	imports: [AutocompleteNextAsyncStory],
};
