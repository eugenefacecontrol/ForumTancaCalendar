import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const repo=process.env.GITHUB_REPOSITORY || 'eugenefacecontrol/ForumTancaCalendar';
if(repo&&!/^[\w.-]+\/[\w.-]+$/.test(repo))throw new Error('Invalid GITHUB_REPOSITORY');
const metadata=`// ==UserScript==
// @name         Forum Tańca Calendar
// @namespace    forumtanca-calendar
// @version      ${version}
// @description  Dodaj zajęcia Forum Tańca do Apple Calendar lub Google Calendar.
// @match        https://forumtanca.pl/*
// @match        https://www.forumtanca.pl/*
// @run-at       document-idle
// @grant        none
${repo?`// @downloadURL  https://raw.githubusercontent.com/${repo}/main/dist/forumtanca.user.js\n// @updateURL    https://raw.githubusercontent.com/${repo}/main/dist/forumtanca.user.js\n`:''}// ==/UserScript==`;
await build({entryPoints:['src/index.ts'],bundle:true,format:'iife',target:'safari15',outfile:'dist/forumtanca.user.js',banner:{js:metadata}});
