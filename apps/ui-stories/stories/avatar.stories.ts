import { HlmAvatar, HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmAvatar>({
	title: 'Avatar',
	component: HlmAvatar,
	imports: [HlmAvatarImports],
	render: ({ ...args }) => ({
		props: { args },
		template: `
    <hlm-avatar ${argsToTemplate(args)}>
      <img src='/mountains.jpg' alt='Spartan logo. A red spearhead with the Angular A'  hlmAvatarImage>
      <span class='bg-sky-600 text-sky-50' hlmAvatarFallback>MT</span>
    </hlm-avatar>
`,
	}),
});

export const Default: Story<HlmAvatar> = {};
