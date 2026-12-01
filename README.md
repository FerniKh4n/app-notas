# APP Notas

Registro de evaluación LOMLOE Canarias para tres cursos en una sola web, con selector de curso:

| Curso | Archivo | Calificación |
|---|---|---|
| 1.º Bach · Matemáticas Aplicadas a las CC. SS. I (MCI) | `site/cursos/mci.html` | numérica 0–10 |
| 4.º ESO · Matemáticas A (MMA) | `site/cursos/mma.html` | IN–SB con rúbricas oficiales |
| 1.º ESO · Tecnología y Digitalización (UEC) | `site/cursos/uec.html` | IN–SB con rúbricas oficiales |

## Datos y acceso

- **Login propio** con usuario y contraseña. No están en el repositorio: son los Secrets `APP_USER` y `APP_PASSWORD`; al publicar se genera `auth.json`, que solo contiene un verificador (PBKDF2-SHA256, 600 000 iteraciones).
- **Datos en Cloud Firestore, cifrados en el navegador (AES-256-GCM)** antes de enviarse. Firestore solo ve texto cifrado.
  - `llaveros/{id}`: la clave de datos y el identificador del cofre, cifrados con una clave derivada de la contraseña. El `id` también se deriva de la contraseña.
  - `cofres/{cofre}/docs/{curso}__{documento}`: el estado de cada curso, cifrado.
  - Las reglas (`firestore.rules`) no permiten listar colecciones: solo se puede leer o escribir un documento si se conoce su ruta, que solo se obtiene con la contraseña.
- **En el navegador no se guarda nada** (ni localStorage, ni IndexedDB, ni caché de Firestore en disco). Al recargar la página hay que volver a entrar.
- No se usa Firebase Authentication. La configuración web de Firebase va en el Secret `FIREBASE_CONFIG`.
- Usa una contraseña larga (12+ caracteres): `auth.json` es público y la seguridad depende de ella.

## Puesta en marcha

1. Firestore → **Reglas**: pegar el contenido de `firestore.rules` y publicar.
2. Secret con la configuración web de Firebase (JSON en una línea):

```powershell
gh secret set FIREBASE_CONFIG -R FerniKh4n/app-notas
```

3. La primera vez que entres, la web te ofrecerá **crear tu espacio**.

## Cambiar la contraseña

```powershell
gh secret set APP_PASSWORD -R FerniKh4n/app-notas
```

```powershell
gh workflow run pages.yml -R FerniKh4n/app-notas
```

Al entrar con la nueva, elige **Recuperar con la contraseña anterior** (una sola vez).
Si se olvida la contraseña y no hay copia .json, los datos no se pueden recuperar.

## Copias de seguridad

Dentro de cada curso: **Ajustes → Descargar copia de seguridad (.json)** y **Restaurar desde copia…**.

## Probar en local

```powershell
# .env.local (no se sube): APP_USER=..., APP_PASSWORD=..., FIREBASE_CONFIG={"apiKey":"...",...}
node build/build.mjs
node build/serve.mjs 8080
```
