// Builds www/ from the untouched Real_Chess_3D.html: copies pinned libraries from node_modules
// and rewrites the CDN URLs to local paths. Run again after editing the game.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const nm = path.join(root, 'node_modules'), www = path.join(root, 'www'), vendor = path.join(www, 'vendor');
let html = fs.readFileSync(path.join(root, 'Real_Chess_3D.html'), 'utf8');

const version = p => JSON.parse(fs.readFileSync(path.join(nm, p, 'package.json'), 'utf8')).version;
function checkVersion(pkg, re) {
  const found = [...html.matchAll(re)].map(m => m[1]);
  if (!found.length) throw new Error(`No ${pkg} URL found in the HTML. Update scripts/vendor.mjs.`);
  for (const v of found) if (v !== version(pkg))
    throw new Error(`HTML wants ${pkg}@${v} but package.json has ${version(pkg)}. Run: npm install -D -E ${pkg}@${v}`);
}
checkVersion('three', /npm\/three@([\d.]+)\//g);
checkVersion('@supabase/supabase-js', /supabase-js@([\d.]+)\//g);
checkVersion('chess.js', /libs\/chess\.js\/([\d.]+)\//g);
checkVersion('cannon', /libs\/cannon\.js\/([\d.]+)\//g);
checkVersion('stockfish.js', /libs\/stockfish\.js\/([\d.]+)\//g);
checkVersion('flag-icons', /flag-icons@([\d.]+)\//g);

fs.rmSync(www, { recursive: true, force: true });
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(path.join(vendor, to)), { recursive: true });
  fs.cpSync(path.join(nm, from), path.join(vendor, to), { recursive: true });
};
copy('three/build/three.webgpu.js', 'three/build/three.webgpu.js');
copy('three/build/three.tsl.js', 'three/build/three.tsl.js');
copy('three/build/three.core.js', 'three/build/three.core.js');
// Only the addons the game imports, plus whatever those import.
const queue = [...html.matchAll(/['"]three\/addons\/([^'"]+\.js)['"]/g)].map(m => m[1]), seen = new Set();
while (queue.length) {
  const f = queue.pop();
  if (seen.has(f)) continue;
  seen.add(f);
  copy('three/examples/jsm/' + f, 'three/addons/' + f);
  const src = fs.readFileSync(path.join(vendor, 'three/addons', f), 'utf8');
  for (const m of src.matchAll(/^\s*(?:import|export)\b[^'";]*?\bfrom\s*['"](\.[^'"]+)['"]/gm))
    queue.push(path.posix.join(path.posix.dirname(f), m[1]));
}
copy('@supabase/supabase-js/dist/umd/supabase.js', 'supabase/supabase.js');
copy('chess.js/chess.js', 'chess/chess.js');
copy('cannon/build/cannon.min.js', 'cannon/cannon.min.js');
copy('stockfish.js/stockfish.js', 'stockfish/stockfish.js');
copy('flag-icons/flags/4x3', 'flags');
for (const [pkg, file] of [['three', 'LICENSE'], ['stockfish.js', 'Copying.txt'], ['flag-icons', 'LICENSE']])
  if (fs.existsSync(path.join(nm, pkg, file))) copy(`${pkg}/${file}`, `licenses/${pkg}-${file}`);

function replace(from, to) {
  if (!html.includes(from)) throw new Error('Expected text not found in the HTML: ' + from.slice(0, 90));
  html = html.split(from).join(to);
}
replace('https://cdn.jsdelivr.net/npm/three@0.180.0/build/', './vendor/three/build/');
replace('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/', './vendor/three/addons/');
replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js', 'vendor/supabase/supabase.js');
replace('https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js', 'vendor/chess/chess.js');
replace('https://cdnjs.cloudflare.com/ajax/libs/cannon.js/0.6.2/cannon.min.js', 'vendor/cannon/cannon.min.js');
// A same-origin worker file instead of a blob that importScripts from the CDN.
replace(`var url=URL.createObjectURL(new Blob(["importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');"],{type:'application/javascript'}));`,
        `var url='vendor/stockfish/stockfish.js';`);
// Flags: bundled SVGs; the game's emoji / white flag fallback stays.
replace(`if(!tried){tried=true;im.removeAttribute('srcset');im.src='https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/'+lc+'.svg'}
    else s.textContent=emojiFlag(cc)||'🏳️';`, `s.textContent=emojiFlag(cc)||'🏳️';`);
replace(`im.srcset='https://flagcdn.com/w40/'+lc+'.png 2x';im.src='https://flagcdn.com/w20/'+lc+'.png';`,
        `im.src='vendor/flags/'+lc+'.svg';`);
replace('<script type="importmap">', '<script src="native-shim.js"></script>\n<script type="importmap">');

const left = html.match(/https?:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|flagcdn\.com|unpkg\.com|fonts\.g)[^'"\s)]*/g);
if (left) throw new Error('CDN URLs still present: ' + left.join(', '));
fs.writeFileSync(path.join(www, 'index.html'), html);
fs.copyFileSync(path.join(root, 'native/native-shim.js'), path.join(www, 'native-shim.js'));
fs.writeFileSync(path.join(www, 'unsupported.html'), '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#15191a;color:#e8ece6;font:18px sans-serif;text-align:center;padding:12vh 24px"><h2>Please update Android System WebView</h2><p>Real Chess 3D needs version 89 or newer. Update it in the Play Store, then open the game again.</p>');
console.log(`www/ ready: ${seen.size} three addons, ${fs.readdirSync(path.join(vendor, 'flags')).length} flags`);
