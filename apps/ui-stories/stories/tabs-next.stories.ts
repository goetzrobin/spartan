import { BrnTabsImports, BrnTabsList } from '@spartan-ng/brain/tabs-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmTabsImports } from '@spartan-ng/helm/tabs-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

type Args = BrnTabsList & { disabled: boolean };

export default defineStories<Args>({
	title: 'Tabs Next',
	component: BrnTabsList,
	args: {
		activateOnFocus: false,
	},
	imports: [BrnTabsImports, HlmTabsImports, HlmCardImports, HlmLabel, HlmInput, HlmButton],
});
export const Default: Story<Args> = {
	render: ({ disabled, ...args }) => ({
		props: { disabled, ...args },
		template: /* HTML */ `
			<hlm-tabs defaultValue="account" class="mx-auto block max-w-3xl">
				<hlm-tabs-list ${argsToTemplate(args)} class="grid w-full grid-cols-2" aria-label="tabs example">
					<button hlmTabsTrigger value="account">Account</button>
					<button hlmTabsTrigger value="password">Password</button>
				</hlm-tabs-list>
				<div hlmTabsContent value="account">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Account</h3>
							<p hlmCardDescription>Make changes to your account here. Click save when you're done.</p>
						</div>
						<p hlmCardContent>
							<label class="my-4 block" hlmLabel>
								Name
								<input class="mt-1.5 w-full" value="Pedro Duarte" hlmInput />
							</label>
							<label class="my-4 block" hlmLabel>
								Username
								<input class="mt-1.5 w-full" placeholder="@peduarte" hlmInput />
							</label>
						</p>
						<div hlmCardFooter><button hlmBtn>Save Changes</button></div>
					</section>
				</div>
				<div hlmTabsContent value="password">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Password</h3>
							<p hlmCardDescription>Change your password here. After saving, you'll be logged out.</p>
						</div>
						<p hlmCardContent>
							<label class="my-4 block" hlmLabel>
								Old Password
								<input class="mt-1.5 w-full" type="password" hlmInput />
							</label>
							<label class="my-4 block" hlmLabel>
								New Password
								<input class="mt-1.5 w-full" type="password" hlmInput />
							</label>
						</p>
						<div hlmCardFooter><button hlmBtn>Save Password</button></div>
					</section>
				</div>
			</hlm-tabs>
		`,
	}),
};

export const Automatic: Story<Args> = {
	render: () => ({
		template: /* HTML */ `
			<hlm-tabs defaultValue="account" class="mx-auto block max-w-3xl">
				<hlm-tabs-list activateOnFocus class="grid w-full grid-cols-2" aria-label="tabs example">
					<button hlmTabsTrigger value="account">Account</button>
					<button hlmTabsTrigger value="password">Password</button>
				</hlm-tabs-list>
				<div hlmTabsContent value="account">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Account</h3>
							<p hlmCardDescription>The arrow keys select the tab they move to.</p>
						</div>
					</section>
				</div>
				<div hlmTabsContent value="password">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Password</h3>
							<p hlmCardDescription>Home and End select the first and the last tab.</p>
						</div>
					</section>
				</div>
			</hlm-tabs>
		`,
	}),
};

export const Vertical: Story<Args> = {
	render: () => ({
		template: /* HTML */ `
			<hlm-tabs defaultValue="account" class="mx-auto flex max-w-3xl flex-row space-x-2" orientation="vertical">
				<hlm-tabs-list aria-label="tabs example">
					<button class="w-full" hlmTabsTrigger value="account">Account</button>
					<button class="w-full" hlmTabsTrigger value="password">Password</button>
					<button class="w-full" hlmTabsTrigger value="danger">Danger Zone</button>
				</hlm-tabs-list>
				<div hlmTabsContent value="account">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Account</h3>
							<p hlmCardDescription>Make changes to your account here. Click save when you're done.</p>
						</div>
						<p hlmCardContent>
							<label class="my-4 block" hlmLabel>
								Name
								<input class="mt-1.5 w-full" value="Pedro Duarte" hlmInput />
							</label>
							<label class="my-4 block" hlmLabel>
								Username
								<input class="mt-1.5 w-full" placeholder="@peduarte" hlmInput />
							</label>
						</p>
						<div hlmCardFooter><button hlmBtn>Save Changes</button></div>
					</section>
				</div>
				<div hlmTabsContent value="password">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Password</h3>
							<p hlmCardDescription>Change your password here. After saving, you'll be logged out.</p>
						</div>
						<p hlmCardContent>
							<label class="my-4 block" hlmLabel>
								Old Password
								<input class="mt-1.5 w-full" type="password" hlmInput />
							</label>
							<label class="my-4 block" hlmLabel>
								New Password
								<input class="mt-1.5 w-full" type="password" hlmInput />
							</label>
						</p>
						<div hlmCardFooter><button hlmBtn>Save Password</button></div>
					</section>
				</div>
				<div hlmTabsContent value="danger">
					<section hlmCard>
						<div hlmCardHeader>
							<h3 hlmCardTitle>Delete Account</h3>
							<p hlmCardDescription>Are you sure you want to delete your account? You cannot undo this action.</p>
						</div>
						<div hlmCardFooter><button variant="destructive" hlmBtn>Delete Account</button></div>
					</section>
				</div>
			</hlm-tabs>
		`,
	}),
};

export const Paginated: Story<Args> = {
	render: () => ({
		template: /* HTML */ `
			<hlm-tabs defaultValue="1" class="mx-auto block max-w-3xl">
				<hlm-paginated-tabs-list>
					<button hlmTabsTrigger value="1">Tab 1</button>
					<button hlmTabsTrigger value="2">Tab 2</button>
					<button hlmTabsTrigger value="3">Tab 3</button>
					<button hlmTabsTrigger value="4">Tab 4</button>
					<button hlmTabsTrigger value="5">Tab 5</button>
					<button hlmTabsTrigger value="6">Tab 6</button>
					<button hlmTabsTrigger value="7">Tab 7</button>
					<button hlmTabsTrigger value="8">Tab 8</button>
					<button hlmTabsTrigger value="9">Tab 9</button>
					<button hlmTabsTrigger value="10">Tab 10</button>
					<button hlmTabsTrigger value="11">Tab 11</button>
					<button hlmTabsTrigger value="12">Tab 12</button>
					<button hlmTabsTrigger value="13">Tab 13</button>
					<button hlmTabsTrigger value="14">Tab 14</button>
					<button hlmTabsTrigger value="15">Tab 15</button>
					<button hlmTabsTrigger value="16">Tab 16</button>
					<button hlmTabsTrigger value="17">Tab 17</button>
					<button hlmTabsTrigger value="18">Tab 18</button>
					<button hlmTabsTrigger value="19">Tab 19</button>
					<button hlmTabsTrigger value="20">Tab 20</button>
				</hlm-paginated-tabs-list>
				<div hlmTabsContent value="1">Tab 1</div>
				<div hlmTabsContent value="2">Tab 2</div>
				<div hlmTabsContent value="3">Tab 3</div>
				<div hlmTabsContent value="4">Tab 4</div>
				<div hlmTabsContent value="5">Tab 5</div>
				<div hlmTabsContent value="6">Tab 6</div>
				<div hlmTabsContent value="7">Tab 7</div>
				<div hlmTabsContent value="8">Tab 8</div>
				<div hlmTabsContent value="9">Tab 9</div>
				<div hlmTabsContent value="10">Tab 10</div>
				<div hlmTabsContent value="11">Tab 11</div>
				<div hlmTabsContent value="12">Tab 12</div>
				<div hlmTabsContent value="13">Tab 13</div>
				<div hlmTabsContent value="14">Tab 14</div>
				<div hlmTabsContent value="15">Tab 15</div>
				<div hlmTabsContent value="16">Tab 16</div>
				<div hlmTabsContent value="17">Tab 17</div>
				<div hlmTabsContent value="18">Tab 18</div>
				<div hlmTabsContent value="19">Tab 19</div>
				<div hlmTabsContent value="20">Tab 20</div>
			</hlm-tabs>
		`,
	}),
};

export const LazyLoading: Story<Args> = {
	render: () => ({
		props: {
			accountLoadedAt: null as string | null,
			passwordLoadedAt: null as string | null,
		},
		template: /* HTML */ `
			<hlm-tabs defaultValue="account" class="mx-auto block max-w-3xl">
				<hlm-tabs-list class="grid w-full grid-cols-2" aria-label="lazy loading tabs example">
					<button hlmTabsTrigger value="account">Account</button>
					<button hlmTabsTrigger value="password">Password</button>
				</hlm-tabs-list>
				<div hlmTabsContent value="account">
					<ng-template hlmTabsContentLazy>
						<section hlmCard>
							<div hlmCardHeader>
								<h3 hlmCardTitle>Account (Lazy)</h3>
								<p hlmCardDescription>This content was lazily loaded when the tab was first activated.</p>
							</div>
							<p hlmCardContent>
								<label class="my-4 block" hlmLabel>
									Name
									<input class="mt-1.5 w-full" value="Pedro Duarte" hlmInput />
								</label>
								<label class="my-4 block" hlmLabel>
									Username
									<input class="mt-1.5 w-full" placeholder="@peduarte" hlmInput />
								</label>
							</p>
							<div hlmCardFooter><button hlmBtn>Save Changes</button></div>
						</section>
					</ng-template>
				</div>
				<div hlmTabsContent value="password">
					<ng-template hlmTabsContentLazy>
						<section hlmCard>
							<div hlmCardHeader>
								<h3 hlmCardTitle>Password (Lazy)</h3>
								<p hlmCardDescription>
									This content was lazily loaded when the tab was first activated. Switch tabs and inspect the DOM to
									verify.
								</p>
							</div>
							<p hlmCardContent>
								<label class="my-4 block" hlmLabel>
									Old Password
									<input class="mt-1.5 w-full" type="password" hlmInput />
								</label>
								<label class="my-4 block" hlmLabel>
									New Password
									<input class="mt-1.5 w-full" type="password" hlmInput />
								</label>
							</p>
							<div hlmCardFooter><button hlmBtn>Save Password</button></div>
						</section>
					</ng-template>
				</div>
			</hlm-tabs>
		`,
	}),
};

export const BrnOnly: Story<Args> = {
	render: () => ({
		template: /* HTML */ `
			<div brnTabs defaultValue="account" class="mx-auto block max-w-3xl">
				<div brnTabsList class="grid w-full grid-cols-2" [attr.aria-label]="'tabs example'">
					<button brnTabsTrigger value="account">Account</button>
					<button brnTabsTrigger value="password">Password</button>
				</div>
				<div brnTabsPanel value="account">Account content</div>
				<div brnTabsPanel value="password">Password content</div>
			</div>
		`,
	}),
};

export const Disabled: Story<Args> = {
	args: {
		disabled: true,
	},
	render: ({ disabled }) => ({
		props: {
			isDisabled: disabled,
		},
		template: /* HTML */ `
			<hlm-tabs defaultValue="account" class="mx-auto block max-w-3xl">
				<hlm-tabs-list class="grid w-full grid-cols-2" aria-label="tabs example">
					<button [disabled]="isDisabled" hlmTabsTrigger value="account">Account</button>
					<button [disabled]="isDisabled" hlmTabsTrigger value="password">Password</button>
				</hlm-tabs-list>
			</hlm-tabs>

			<div class="mt-6 flex justify-center">
				<button
					(click)="isDisabled = !isDisabled"
					name="disabled-toggle"
					hlmBtn
					role="switch"
					[attr.aria-checked]="isDisabled"
				>
					Toggle disabled
				</button>
			</div>
		`,
	}),
};

export const Indicator: Story<Args> = {
	render: () => ({
		template: /* HTML */ `
			<hlm-tabs defaultValue="overview" class="mx-auto block max-w-3xl">
				<hlm-tabs-list variant="line" aria-label="tabs with an indicator">
					<button hlmTabsTrigger value="overview">Overview</button>
					<button hlmTabsTrigger value="projects">Projects and teams</button>
					<button hlmTabsTrigger value="account">Account</button>
					<hlm-tabs-indicator />
				</hlm-tabs-list>
				<div hlmTabsContent value="overview">Overview content</div>
				<div hlmTabsContent value="projects">Projects content</div>
				<div hlmTabsContent value="account">Account content</div>
			</hlm-tabs>
		`,
	}),
};

export const Unmounted: Story<Args> = {
	render: () => ({
		template: /* HTML */ `
			<hlm-tabs defaultValue="account" class="mx-auto block max-w-3xl">
				<hlm-tabs-list class="grid w-full grid-cols-2" aria-label="tabs with unmounted panels">
					<button hlmTabsTrigger value="account">Account</button>
					<button hlmTabsTrigger value="password">Password</button>
				</hlm-tabs-list>
				<ng-template hlmTabsPresence="account">
					<div hlmTabsContent id="account-panel">Account content</div>
				</ng-template>
				<ng-template hlmTabsPresence="password">
					<div hlmTabsContent id="password-panel">Password content</div>
				</ng-template>
			</hlm-tabs>
		`,
	}),
};
