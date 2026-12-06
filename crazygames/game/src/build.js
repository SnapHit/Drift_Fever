/* THE BUILD LABEL (6 December 2026, by the author's word: play testers
   give feedback while the game changes under them, so the title and the
   park's list say which build they are on). In the repository this is
   'dev'; the site's build (tools/build-site.js) writes the deployed
   commit and its time, Sydney, into dist/src/build.js, and
   publish-check.sh checks the live one names the commit it checks. */
export const BUILD = { id: 'dev', when: '' };
