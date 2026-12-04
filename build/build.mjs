// Genera dist/ a partir de site/ con dos archivos que NO están en el repositorio:
//  - auth.json: verificador de la contraseña (APP_USER + APP_PASSWORD), sin la contraseña.
//  - firebase-config.json: configuración web de Firebase (FIREBASE_CONFIG, JSON).
// En GitHub los valores vienen de los Secrets; en local, opcionalmente, de .env.local (no se sube).
import { pbkdf2Sync, randomBytes, createCipheriv } from 'node:crypto';
import { cpSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site'), DIST = join(ROOT, 'dist');
const ITER = 600000;

const envFile = join(ROOT, '.env.local');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
const fail = m => { console.error(m); process.exit(1); };

const user = (process.env.APP_USER || '').trim().toLowerCase();
const pass = process.env.APP_PASSWORD || '';
if (!user || !pass) fail('Faltan APP_USER y/o APP_PASSWORD.');
if (pass.length < 10) console.warn('Aviso: la contraseña tiene menos de 10 caracteres. Usa una más larga.');

let cfg; try { cfg = JSON.parse(process.env.FIREBASE_CONFIG || ''); } catch { cfg = null; }
const need = ['apiKey', 'authDomain', 'projectId', 'appId'];
if (!cfg || need.some(k => !cfg[k])) fail('Falta FIREBASE_CONFIG o no es válido (JSON con ' + need.join(', ') + ').');
const fb = Object.fromEntries(['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'].filter(k => cfg[k]).map(k => [k, cfg[k]]));

const salt = randomBytes(16), iv = randomBytes(12);
const key = pbkdf2Sync(Buffer.from(user + '\n' + pass, 'utf8'), salt, ITER, 32, 'sha256');
const cipher = createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([cipher.update('ok', 'utf8'), cipher.final(), cipher.getAuthTag()]);

rmSync(DIST, { recursive: true, force: true });
cpSync(SITE, DIST, { recursive: true });
// Versión de esta publicación: los cursos y el shim se piden con ?v=… para que el navegador no use una copia vieja.
const BUILD = ((process.env.GITHUB_SHA || '').slice(0, 10) || Date.now().toString(36)).replace(/[^\w]/g, '');
for (const f of ['index.html', 'cursos/mci.html', 'cursos/mma.html', 'cursos/uec.html', 'sin-conexion.html']) {
  const p = join(DIST, f);
  if (existsSync(p)) writeFileSync(p, readFileSync(p, 'utf8').replaceAll('__BUILD__', BUILD));
}
writeFileSync(join(DIST, 'auth.json'), JSON.stringify({ v: 1, iter: ITER, salt: salt.toString('base64'), iv: iv.toString('base64'), ct: ct.toString('base64') }));
writeFileSync(join(DIST, 'firebase-config.json'), JSON.stringify(fb));
writeFileSync(join(DIST, '.nojekyll'), '');
console.log('dist/ generado (Firebase: ' + fb.projectId + ')');
