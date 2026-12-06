import { provideZoneChangeDetection, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import 'zone.js';

import { appConfig } from './app.config';
import { App } from './app/app';

const changeDetection = import.meta.env.VITE_ZONELESS ? provideZonelessChangeDetection() : provideZoneChangeDetection();

bootstrapApplication(App, { ...appConfig, providers: [changeDetection, ...appConfig.providers] }).catch((err) =>
	console.error(err),
);
