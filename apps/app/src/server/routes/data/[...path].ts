import { defineEventHandler } from 'h3';

// Nitro serves the files in src/public/data before it reaches this route, so this only answers for
// data files that do not exist. The docs loaders expect a 404 for those (e.g. data-table has no
// ui-api file). Without this route the request falls through to the page renderer, which starts a
// second Angular app inside the running one: the prerender then logs NG0909 and never finishes.
export default defineEventHandler(() => new Response('Not Found', { status: 404 }));
