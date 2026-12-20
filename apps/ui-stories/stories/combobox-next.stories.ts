import { type BrnCombobox } from '@spartan-ng/brain/combobox-next';
import { HlmCombobox, HlmComboboxImports } from '@spartan-ng/helm/combobox-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnCombobox>({
	title: 'Combobox Next',
	component: HlmCombobox,
	imports: [HlmComboboxImports],
});

/** A single combobox with the input beside the trigger. */
export const Default: Story<BrnCombobox> = {
	notes: {
		try: 'Type "an", move with the arrow keys and press Enter.',
		expect:
			'The list filters while typing, the highlighted item follows the arrow keys, and Enter fills the input with the item and closes the list.',
	},
	render: () => ({
		template: `
    <div hlmCombobox class='w-64'>
      <input hlmComboboxInput id='fruit' aria-label='Fruit' placeholder='Select a fruit' />
      <button hlmComboboxTrigger id='fruit-trigger' aria-label='Open fruits'>▾</button>
      <button hlmComboboxClear id='fruit-clear' aria-label='Clear'>×</button>
      <div hlmComboboxContent *hlmComboboxPortal>
        <div hlmComboboxEmpty>No fruit found.</div>
        <div hlmComboboxList>
          <div hlmComboboxItem value='Apple'>Apple<span hlmComboboxItemIndicator>✓</span></div>
          <div hlmComboboxItem value='Banana'>Banana<span hlmComboboxItemIndicator>✓</span></div>
          <div hlmComboboxItem value='Mango'>Mango<span hlmComboboxItemIndicator>✓</span></div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** A multiple combobox: picks toggle and keep the list open. */
export const Multiple: Story<BrnCombobox> = {
	notes: {
		try: 'Pick two fruits, then press Backspace in the empty input.',
		expect: 'Each pick marks its item selected and keeps the list open. Backspace drops the last picked fruit.',
	},
	render: () => ({
		template: `
    <div hlmCombobox multiple class='w-80'>
      <div hlmComboboxChips>
        <input hlmComboboxInput id='fruits' aria-label='Fruits' placeholder='Add fruits' />
      </div>
      <div hlmComboboxContent *hlmComboboxPortal>
        <div hlmComboboxEmpty>No fruit found.</div>
        <div hlmComboboxList>
          <div hlmComboboxItem value='Apple'>Apple</div>
          <div hlmComboboxItem value='Banana'>Banana</div>
          <div hlmComboboxItem value='Mango'>Mango</div>
        </div>
      </div>
    </div>
       `,
	}),
};
