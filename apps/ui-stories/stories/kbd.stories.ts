import { HlmKbd, HlmKbdImports } from '@spartan-ng/helm/kbd';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmKbd>({
	title: 'Kbd',
	component: HlmKbd,
	imports: [HlmKbdImports],
});

export const Default: Story<HlmKbd> = {
	render: () => ({
		template: `

 <div class="flex flex-col items-center gap-4">
      <kbd hlmKbdGroup>
        <kbd hlmKbd>⌘</kbd>
        <kbd hlmKbd>⇧</kbd>
        <kbd hlmKbd>⌥</kbd>
        <kbd hlmKbd>⌃</kbd>
      </kbd>
         <kbd hlmKbdGroup>
        <kbd hlmKbd>Ctrl</kbd>
        <span>+</span>
        <kbd hlmKbd>B</kbd>
      </kbd>
    </div>
		`,
	}),
};
