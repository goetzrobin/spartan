import { FormsModule } from '@angular/forms';
import { BrnLabel } from '@spartan-ng/brain/label';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories({
	title: 'Label',
	component: HlmLabel,
	imports: [HlmInput, HlmLabel, BrnLabel, FormsModule],
});

export const Default: Story<HlmLabel> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <label hlmLabel ${argsToTemplate(args)}>E-Mail
        <input class='w-80' hlmInput  type='email' placeholder='Email'/>
    </label>
    `,
	}),
};

export const InputRequired: Story<HlmLabel> = {
	render: ({ ...args }) => ({
		props: { ...args, value: '' },
		template: `
    <label hlmLabel ${argsToTemplate(args)}>E-Mail *
        <input [(ngModel)]="value" class='w-80' hlmInput  type='email' placeholder='Email *' required/>
    </label>
    `,
	}),
};

export const CustomId: Story<BrnLabel> = {
	args: { id: 'my-id' },
	render: ({ ...args }) => ({
		props: args,
		template: `
    <label hlmLabel ${argsToTemplate(args)}>E-Mail
        <input class='w-80' hlmInput  type='email' placeholder='Email'/>
    </label>
    `,
	}),
};
