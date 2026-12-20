import { type BrnAutocomplete } from '@spartan-ng/brain/autocomplete-next';
import { HlmAutocomplete, HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnAutocomplete>({
	title: 'Autocomplete Next',
	component: HlmAutocomplete,
	imports: [HlmAutocompleteImports],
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
        <button hlmAutocompleteClear id='fruit-clear' aria-label='Clear'>×</button>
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
