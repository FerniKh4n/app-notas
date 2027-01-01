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

**Desde la web:** Perfil → Cambiar la contraseña. La clave de datos pasa a un llavero nuevo (derivado de
la contraseña nueva) y el llavero antiguo se queda solo con una marca «moved», así que la contraseña
anterior deja de funcionar aunque siga coincidiendo con `auth.json`. El login acepta una contraseña si
coincide con `auth.json` **o** si tiene llavero propio. No hace falta tocar GitHub.

**Desde GitHub** (también sirve):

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

Todo de una vez: **Perfil → Descargar copia completa** (todos los años y cursos, datos del docente y
preferencias). **Restaurar copia completa…** descarga antes una copia de lo actual y después sustituye
los datos. Las copias completas no se abren en el modo sin conexión: allí se usan las de cada curso.

## Perfil

Documento cifrado `_app__perfil`: datos del docente (salen en la cabecera de los informes e impresiones),
tema claro/oscuro, tamaño de letra, qué se abre al entrar, cierre de sesión por inactividad y fecha del
acceso anterior. En los cursos, el tema y la letra los aplica `claude-shim.js` (el modo oscuro invierte
los colores en pantalla; al imprimir se usan los normales). También muestra el espacio usado por cada
curso frente al límite de 1 MiB por documento de Firestore.

El logo del centro y la firma escaneada se suben en Perfil y se guardan cifrados dentro del perfil
(nunca en el repositorio): se recortan los márgenes y se reducen a 400 px; en la firma el fondo del papel
se vuelve transparente.

## Informes para familias

Cada informe lleva: centro, departamento y docente, con el logo arriba a la derecha; alumno/a, grupo,
materia, evaluación, año escolar y fecha; calificación; nivel o nota de cada criterio (y, si se marca,
el descriptor de la rúbrica); **evolución** (calificación de la 1.ª, 2.ª y 3.ª evaluación); **qué tiene que
reforzar** (criterios en IN/NP o por debajo de 5) con recomendaciones opcionales (`g.recs[alumno][evaluación]`);
**entregas pendientes** (productos que cuentan, con algún registro en el grupo, que el alumno/a no ha
entregado, tiene en NP o sin terminar); observaciones; y al pie la **atención a familias** y la **firma**.

## Productos e instrumentos de evaluación

La pestaña **Productos** (clave interna `instrumentos`, por compatibilidad con los datos) recoge lo que hace o entrega el
alumnado y sirve de evidencia: examen, proyecto, exposición… Cada producto guarda en `ins.iev` los **instrumentos de
evaluación** con los que se valora (rúbrica, lista de control, escala de valoración, observación sistemática, pauta de
corrección, diario de clase u otros escritos a mano). Salen en la lista de productos y, en el informe para familias, al
pasar el ratón por la etiqueta de cada producto.

## Informe de suspenso y plan de recuperación

Informes → Tipo de informe → «Suspenso y plan de recuperación» (los tres cursos; lo genera
`site/informe-recup.js`). Copia la estética del modelo del centro (Arial, títulos en negrita subrayados,
tabla con bordes negros, cabecera con el logo del centro y `site/img/cabecera-gobcan.jpg`, y la dirección
del centro de Perfil al pie). Contenido: materia, docente, curso/grupo, tutor/a, alumno/a y
calificación; competencias y criterios **evaluados** y **no superados** y sus **descriptores
operativos**; dificultades (brecha social o digital, NEAE); fecha y firma; observaciones (con frases rápidas)
y **plan de recuperación** común al grupo (empieza con el texto modelo). Sale por defecto para el alumnado
suspenso de la evaluación (IN o menos de 5). Se descarga en PDF (generado en el navegador,
sin librerías) o en `.odt` editable (Word / LibreOffice). Los descriptores operativos salen de `site/descriptores.js` (los de cada
criterio en los currículos de Canarias; en «no superados», solo los de los criterios suspendidos). En la pestaña
Criterios se pueden sustituir por competencia (`state.riDesc`); el resto se guarda en el grupo (`g.recInf`).

## Mejoras del 2.º trimestre (versión 2.1)

Están en `site/extras.js` (`window.EXTRAS`), común a los tres cursos. Cada curso le pasa sus funciones con
`xtApi()` (cálculo de notas, guardado, diálogos…) y lo engancha en sus pantallas; las acciones y cambios empiezan por `xt`.

- **Recuperaciones** (pestaña): seguimiento del alumnado con una evaluación suspensa. Se guarda en `g.recup[evaluación][alumno]`
  = `{ ent, entF, prueba, est, obs }`; `est` = `si` / `no` / vacío (pendiente). En Bachillerato puede crear el producto
  de categoría «Recuperación» con los criterios no superados.
- **Cerrar una evaluación** (Resumen): `g.cierres[evaluación]` = `{ fecha, cum, notas: { alumno: nota } }`. El Resumen marca con ⚠
  las calificaciones que cambian después, y el Registro avisa si el producto es de una evaluación cerrada.
- **Alerta temprana** (Resumen): calificación suspensa, 2 o más criterios por debajo del suficiente o 2 o más entregas pendientes.
- **Notas para Pincel Ekade** (Resumen): lista en orden alfabético con la calificación, para copiar.
- **Registro rápido (móvil)** (Registro): un alumno/a cada vez con botones grandes.
- **Fechas de cada evaluación** (Ajustes): `state.evalIni = { 2: fecha, 3: fecha }`; la evaluación de un producto sale de su fecha.
- **Análisis de resultados** (Informes): también en PDF; la valoración se guarda en `g.anaObs[evaluación]`.
- **Ficha del alumno/a**: evolución (gráfica y criterios por evaluación) y atención a la diversidad (`div`, `dnote`, `brecha`,
  `adap`; las dos últimas rellenan el informe de suspenso).
- **Hoja de registro** (Productos → Hoja) en PDF.
- **Calendario** (pestaña propia desde la 2.1.1, `viewCal`): vista mensual y por semanas, con el estado de cada producto, hoy y el comienzo
  de cada evaluación. Guarda la vista en `state.ui.xtCalV` (`mes` / `sem`) y el mes en `state.ui.xtCalM`.

Los PDF nuevos usan `RECUP.mkPdf` (en `informe-recup.js`): texto y tablas, sin librerías.

## Versión 2.2

- **Indicador de guardado** (`EXTRAS.saveInd`): cada curso le pasa su estado (guardando, guardado, error, detenido, sin base de datos);
  con el navegador sin conexión pone «Sin conexión» y, al volver, reintenta el guardado si el último falló.
- **Aviso «Deshacer»** (`EXTRAS.undoToast`): sale al registrar un cambio en el historial de deshacer de cada curso. uec tiene ya
  el mismo historial (↶ ↷, Ctrl+Z / Ctrl+Y) que mci y mma.
- **Registro por evaluaciones** (`regPeriod`, `regTabs`): la evaluación sale del producto abierto; si no hay, de `state.ui.xtRegP`.
- **Entrega opcional** (`opcional`): `ins.opt` = true/false, o sin valor = automático (categoría «Recuperación…» o nombre con
  «recuperación», «subida» o «subir»). Lo opcional sin entregar tiene estado `opc` y no cuenta como pendiente.
- **Calendario escolar** (`site/calendario-escolar.js`, `window.CAL_ESCOLAR`): por año escolar (clave «2026/27», del nombre del año
  en APP Notas). Para un curso nuevo, añadir su entrada con `ini2`, `ini3` y `dias`.
- Se quita la alerta temprana del Resumen. El informe para familias se llama «Seguimiento Familias».

## Probar en local

```powershell
# .env.local (no se sube): APP_USER=..., APP_PASSWORD=..., FIREBASE_CONFIG={"apiKey":"...",...}
node build/build.mjs
node build/serve.mjs 8080
```

## Modo sin conexión

Si la web o Firestore no funcionan, abre `site/sin-conexion.html` (doble clic desde la carpeta del
repositorio; no hace falta internet) o `https://fernikh4n.github.io/app-notas/sin-conexion.html`.
Elige el curso, carga tu copia con Ajustes → Restaurar desde copia, trabaja y, antes de cerrar,
Ajustes → Descargar copia. No se guarda nada en el navegador: todo vive en la memoria de la página.
Cuando la web vuelva, restaura allí la copia nueva.

## Años escolares y cursos

Tras entrar se elige el año escolar. Los tres cursos originales (MCI, MMA, UEC) forman el
«Curso 2026/27» y conservan sus datos tal cual. Desde el selector de cursos («+ Añadir o quitar
cursos…») se crean cursos nuevos eligiendo ESO o Bachillerato y la materia: se cargan sus criterios
desde `site/curriculos.js` (generado a partir de los PDF del currículo de Canarias). La ESO usa la app
de 4.º MMA (IN–SB) y el Bachillerato la de 1.º MCI (0–10). «+ Nuevo año escolar» copia los cursos que
elijas con sus criterios y ajustes, pero sin alumnado ni notas. Quitar un curso no borra sus datos.

## Versiones

`site/version.js` guarda el número de versión, la fecha y las novedades. Se ve en el login, en la
pantalla de años, en la barra superior («v1.5») y al pie de Perfil; al pulsarlo se abre «Novedades».
**En cada cambio publicado:** subir el número (1.5 → 1.6…) y añadir una entrada arriba de `novedades`.
