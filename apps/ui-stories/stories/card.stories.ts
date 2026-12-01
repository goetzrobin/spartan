import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmCard>({
	title: 'Card',
	component: HlmCard,
	imports: [HlmCardImports, HlmLabel, HlmInput, HlmButton, HlmBadge, HlmSelectImports],
});

export const Default: Story<HlmCard> = {
	render: () => ({
		template: `
    <section class='max-w-lg mx-auto' hlmCard>
      <div hlmCardHeader>
        <h3 hlmCardTitle>Create new project</h3>
        <p hlmCardDescription>
          Deploy your new project in one-click.
        </p>
      </div>
      <p hlmCardContent>
       <label class='block' hlmLabel>Name
       <input class='w-full mt-1.5' placeholder='Name of your project' hlmInput>
       </label>
       <label class='block my-4' hlmLabel>Framework
       <hlm-select class="inline-block w-full mt-1.5">
            <hlm-select-trigger class="w-full">
                <hlm-select-value placeholder="Select an option" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                <hlm-select-item value="Angular">Angular</hlm-select-item>
                <hlm-select-item value="React">React</hlm-select-item>
                <hlm-select-item value="Vue">Vue</hlm-select-item>
              </hlm-select-group>
            </hlm-select-content>
        </hlm-select>
       </label>
      </p>
      <div hlmCardFooter class='justify-between'>
        <button hlmBtn variant='ghost'>Cancel</button>
        <button hlmBtn>Create</button>
      </div>
    </section>
    `,
	}),
};

export const Transposed: Story<HlmCard> = {
	render: () => ({
		template: `
    <section class='max-w-lg mx-auto' hlmCard>
       <div hlmCardHeader direction='row'>
        <h3 hlmCardTitle>AngularGPT</h3>
        <p hlmCardDescription>
          <span variant='secondary' class='mt-1.5' hlmBadge>beta</span>
        </p>
      </div>
      <p hlmCardContent>
       <label class='block' hlmLabel>E-mail
       <input class='w-full mt-1.5' placeholder='you@spartan-ng' hlmInput>
       </label>
         <label class='block my-4' hlmLabel>Password
       <input class='w-full mt-1.5' type='password' hlmInput>
       </label>
      </p>
      <div hlmCardFooter direction='column'>
        <button hlmBtn>Sign In</button>
        <button hlmBtn variant='ghost'>Create Account</button>
      </div>
    </section>
    `,
	}),
};
