export const packageInstallCommands = {
	cli: {
		pnpm: 'pnpm add -D @spartan-ng/cli',
		npm: 'npm install -D @spartan-ng/cli',
		yarn: 'yarn add -D @spartan-ng/cli',
		bun: 'bun add --dev @spartan-ng/cli',
	},
	brn: {
		pnpm: 'pnpm add @spartan-ng/brain',
		npm: 'npm install @spartan-ng/brain',
		yarn: 'yarn add @spartan-ng/brain',
		bun: 'bun add @spartan-ng/brain',
	},
	'brn-update': {
		pnpm: 'pnpm add @spartan-ng/brain@latest @spartan-ng/cli@latest',
		npm: 'npm install @spartan-ng/brain@latest @spartan-ng/cli@latest',
		yarn: 'yarn add @spartan-ng/brain@latest @spartan-ng/cli@latest',
		bun: 'bun add @spartan-ng/brain@latest @spartan-ng/cli@latest',
	},
	cdk: {
		pnpm: 'pnpm add @angular/cdk',
		npm: 'npm install @angular/cdk',
		yarn: 'yarn add @angular/cdk',
		bun: 'bun add @angular/cdk',
	},
} as const;

export type InstallPackage = keyof typeof packageInstallCommands;
export type PackageManager = keyof (typeof packageInstallCommands)['cli'];
