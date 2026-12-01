// Genera dist/ a partir de site/ y crea dist/auth.json con el usuario y la contraseña
// que llegan por variables de entorno (APP_USER, APP_PASSWORD). En GitHub vienen de los
// Secrets del repositorio; en local, opcionalmente, de un archivo .env.local (no se sube).
// auth.json no contiene la contraseña: solo una sal y un "verificador" cifrado con una
// clave derivada (PBKDF2-SHA256) de usuario + contraseña.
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

const user = (process.env.APP_USER || '').trim().toLowerCase();
const pass = process.env.APP_PASSWORD || '';
if (!user || !pass) {
  console.error('Faltan APP_USER y/o APP_PASSWORD (Secrets del repositorio en GitHub, o .env.local en local).');
  process.exit(1);
}
if (pass.length < 10) console.warn('Aviso: la contraseña tiene menos de 10 caracteres. Usa una más larga.');

const salt = randomBytes(16), iv = randomBytes(12);
const key = pbkdf2Sync(Buffer.from(user + '\n' + pass, 'utf8'), salt, ITER, 32, 'sha256');
const cipher = createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([cipher.update('ok', 'utf8'), cipher.final(), cipher.getAuthTag()]);

rmSync(DIST, { recursive: true, force: true });
cpSync(SITE, DIST, { recursive: true });
writeFileSync(join(DIST, 'auth.json'), JSON.stringify({ v: 1, iter: ITER, salt: salt.toString('base64'), iv: iv.toString('base64'), ct: ct.toString('base64') }));
writeFileSync(join(DIST, '.nojekyll'), '');
console.log('dist/ generado con auth.json');
