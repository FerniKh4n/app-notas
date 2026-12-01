# APP Notas

Registro de evaluación LOMLOE Canarias para tres cursos en una sola web, con selector de curso:

| Curso | Archivo | Calificación |
|---|---|---|
| 1.º Bach · Matemáticas Aplicadas a las CC. SS. I (MCI) | `site/cursos/mci.html` | numérica 0–10 |
| 4.º ESO · Matemáticas A (MMA) | `site/cursos/mma.html` | IN–SB con rúbricas oficiales |
| 1.º ESO · Tecnología y Digitalización (UEC) | `site/cursos/uec.html` | IN–SB con rúbricas oficiales |

Cada curso conserva sus criterios, rúbricas, escala y procedimientos de cálculo.

## Acceso y privacidad

- La web pide **usuario y contraseña**. No están en este repositorio: se guardan como *Secrets* de GitHub (`APP_USER`, `APP_PASSWORD`) y el workflow genera con ellos un `auth.json` que solo contiene una sal y un verificador cifrado (PBKDF2-SHA256, 600 000 iteraciones). Usa una contraseña larga (12+ caracteres).
- Las notas **no salen del navegador**: se guardan en IndexedDB **cifradas (AES-256-GCM)** con una clave que solo se desbloquea con tu contraseña. No hay servidor ni sincronización entre equipos.
- Este repositorio no contiene datos de alumnado.

## Copias de seguridad (importante)

Como los datos viven en el navegador, descarga una copia cada semana: dentro de cada curso, **Ajustes → Descargar copia de seguridad (.json)**. La misma opción sirve para pasar los datos a otro ordenador (**Restaurar desde copia…**).

### Pasar los datos desde las apps de Claude

1. Abre cada app en claude.ai → Ajustes → *Descargar copia de seguridad (.json)*.
2. En esta web, elige el curso → Ajustes → *Restaurar desde copia…* y selecciona el archivo de ese curso.

## Cambiar la contraseña

```powershell
gh secret set APP_PASSWORD
gh workflow run pages.yml
```

La próxima vez que entres, la web te pedirá también la contraseña anterior una sola vez para volver a cifrar los datos guardados en ese navegador.

## Probar en local

```powershell
# .env.local (no se sube): APP_USER=... y APP_PASSWORD=...
node build/build.mjs
node build/serve.mjs 8080
```
