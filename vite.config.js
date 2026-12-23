import { defineConfig } from 'vite';
import { parseAst } from 'rollup/parseAst';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const localHost = '127.0.0.1';

// Application-specific release protection, not a general Three.js build.
// Each approved base has an independently verified, complete input digest.
const inputs = new Map([
  ['./', '7a3a7322cd66046ca8913fe6fc99036409f93146540e9c0e28a0817879814ac4'],
  ['/', '2fd86062ff5e54590960e8142fe4303d6c76243add0bfff64a2cf738da78536b'],
  ['/christmas-symphony-of-light/', 'db6f2176c75d9232975718b8e98728e76c576e04f9bc051030f5e7565d86403b'],
]);
const moduleHashes = new Map([
  ['three/build/three.core.js', '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578'],
  ['three/build/three.module.js', '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341'],
]);
const methodHash = '22df8fa534231f3f88e0e0e0ba362626be49e0101a87329fde24d47c8b1120d0';
const anchors = ['setFromAttributeAndIndices', 'getBarycoord', 'isFrontFacing', 'intersectsBox', 'closestPointToPoint'];
const sha = value => createHash('sha256').update(value).digest('hex');
const key = node => node?.name ?? node?.value;
function* walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type) yield node;
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) yield* walk(child);
    } else if (value && typeof value === 'object') yield* walk(value);
  }
}

function appOnlyTriangleExclusion() {
  let config, result, expectedOutput;
  return {
    name: 'route-b-exact-app-only-method-exclusion',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      config = resolved;
      if (!inputs.has(config.base) || config.build.sourcemap) {
        throw new Error('Route B guard: unqualified base or sourcemap');
      }
      for (const [name, version] of [['three', '0.187.0'], ['vite', '7.3.1'], ['rollup', '4.57.0']]) {
        const pkg = JSON.parse(fs.readFileSync(path.join(config.root, 'node_modules', name, 'package.json'), 'utf8'));
        if (pkg.version !== version) throw new Error('Route B guard: unexpected ' + name + ' version');
      }
      for (const [file, digest] of moduleHashes) {
        const input = fs.readFileSync(path.join(config.root, 'node_modules', file));
        if (sha(input) !== digest) throw new Error('Route B guard: changed module identity: ' + file);
      }
    },
    renderChunk: {
      order: 'post',
      handler(code, chunk, opts) {
        const digest = sha(code);
        if (result || !chunk.isEntry || opts.sourcemap || opts.format !== 'es' || digest !== inputs.get(config.base)) {
          this.error('Route B guard: unexpected chunk identity, entry status, format or sourcemap: ' + digest);
        }
        const ids = Object.keys(chunk.modules);
        const root = fs.realpathSync(config.root);
        const realIds = ids.filter(id => !id.startsWith('\0')).map(id => fs.realpathSync(id.split('?')[0]));
        const expectedModules = [...moduleHashes.keys()].map(file => fs.realpathSync(path.join(root, 'node_modules', file)));
        if (realIds.some(id => !id.startsWith(root + path.sep)) || expectedModules.some(id => !realIds.includes(id))) {
          this.error('Route B guard: unexpected module provenance');
        }
        const ast = parseAst(code);
        const classes = [...walk(ast)].filter(node => ['ClassDeclaration', 'ClassExpression'].includes(node.type));
        const matching = classes.filter(cls => anchors.every(name => cls.body.body.some(member => member.type === 'MethodDefinition' && key(member.key) === name)));
        if (matching.length !== 1) this.error('Route B guard: ambiguous Triangle class');
        const members = matching[0].body.body.filter(member => member.type === 'MethodDefinition' && key(member.key) === 'closestPointToPoint');
        if (members.length !== 1 || matching[0].body.body.length !== 23) this.error('Route B guard: nonunique method or changed class structure');
        const member = members[0];
        const body = code.slice(member.start, member.end);
        if (sha(body) !== methodHash || member.start !== 84275 || member.end !== 85011 || Buffer.byteLength(body) !== 736) {
          this.error('Route B guard: changed member identity');
        }
        expectedOutput = code.slice(0, member.start) + code.slice(member.end);
        parseAst(expectedOutput);
        result = { input: digest, output: sha(expectedOutput) };
        return { code: expectedOutput, map: null };
      },
    },
    generateBundle: {
      order: 'post',
      handler(opts, bundle) {
        const chunks = Object.values(bundle).filter(item => item.type === 'chunk');
        if (!result || chunks.length !== 1 || chunks[0].code !== expectedOutput || chunks[0].map ||
            Object.keys(bundle).some(file => file.endsWith('.map'))) {
          this.error('Route B guard: final bundle differs');
        }
        this.info('Route B guard PASS: ' + config.base + ' ' + result.input + ' -> ' + result.output + ' (' + chunks[0].fileName + ')');
      },
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: 'public',
  plugins: [appOnlyTriangleExclusion()],
  build: { emptyOutDir: true, sourcemap: false, license: { fileName: 'THIRD_PARTY_NOTICES.md' } },
  server: {
    host: localHost,
    port: 5173,
    strictPort: true,
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/references/**', '**/.phase01-local/**'],
    },
  },
  preview: { host: localHost, port: 4173, strictPort: true },
});
