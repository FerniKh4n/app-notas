/* Versión de APP Notas y novedades. Al publicar un cambio: subir el número y añadir una entrada arriba. */
window.APP_VERSION = {
  v: '2.2.1',
  fecha: '2027-01-01',
  novedades: [
    { v: '2.2.1', fecha: '2027-01-01', cambios: [
      'La barra de arriba de cada curso (título, deshacer, guardado, grupo y botones) va en una sola línea en el ordenador: si no cabe, el título se acorta con «…» (entero al pasar el ratón). En el móvil, el desplegable del grupo ya no se sale de la pantalla.'
    ] },
    { v: '2.2', fecha: '2027-01-01', cambios: [
      'Indicador de guardado arriba, en color: «✓ Guardado» con la hora, «Guardando…», o en rojo «⚠ No se ha guardado» / «⚠ Sin conexión». Si falla, se vuelve a intentar solo al recuperar la conexión.',
      'Deshacer: tras cada cambio sale abajo un aviso con «↶ Deshacer» durante unos segundos. 1.º ESO Tecnología tiene ahora también los botones ↶ ↷ y Ctrl+Z / Ctrl+Y, como los otros cursos.',
      'Registro: pestañas «1.ª evaluación», «2.ª evaluación» y «3.ª evaluación»; el desplegable solo muestra los productos de la evaluación elegida.',
      'Entregas: los productos opcionales (recuperación, subir nota…) no cuentan como pendientes para quien no los entrega; salen con «—». Se marcan solos por el nombre o la categoría, y se puede cambiar en el producto («Entrega opcional»).',
      'Calendario: sale el calendario escolar del centro del curso 2026/27 (festivos, vacaciones, días de libre disposición, sesiones de evaluación, reuniones con las familias y entrega de calificaciones). En Ajustes, un botón pone las fechas de cada evaluación según ese calendario (2.ª: 11/01/27, 3.ª: 29/03/27).',
      'Informes: el informe para familias se llama ahora «Seguimiento Familias».',
      'Resumen: se quita la alerta temprana.'
    ] },
    { v: '2.1.2', fecha: '2027-01-01', cambios: [
      'Copia de seguridad: la copia completa (Perfil) ya cuenta en cada curso. El aviso «Tu última copia de seguridad es de hace… días» y Ajustes usan la más reciente entre la copia del curso y la copia completa. Cuenta a partir de la próxima copia completa que descargues.'
    ] },
    { v: '2.1.1', fecha: '2027-01-01', cambios: [
      'Nueva pestaña «Calendario» (antes estaba dentro de Productos). Vista de mes, como un calendario de pared, y vista por semanas. Cada producto sale en su día con el color de su estado (próximo, sin corregir, a medias, corregido); al pulsarlo vas a registrar sus notas. También marca hoy, el comienzo de cada evaluación (fechas de Ajustes) y los días en que se juntan pruebas escritas.'
    ] },
    { v: '2.1', fecha: '2027-01-01', cambios: [
      'Nueva pestaña «Recuperaciones»: seguimiento del alumnado que suspendió una evaluación (entrega de resúmenes y ejercicios, nota de la prueba escrita y si la recupera). «Recuperada» sale en el Resumen y en el informe para familias.',
      'Cerrar una evaluación (en el Resumen): guarda las calificaciones entregadas en Pincel Ekade y marca con ⚠ las que cambien después. Al registrar notas de una evaluación cerrada, la app lo avisa.',
      'Alerta temprana en el Resumen: quién va mal en la evaluación (calificación suspensa, 2 o más criterios por debajo o 2 o más entregas pendientes).',
      'Botón «Notas para Pincel Ekade»: la lista en orden alfabético con la calificación, para copiar y pegar.',
      'Registro rápido (móvil), en el Registro: un alumno/a cada vez con botones grandes.',
      'Fechas de cada evaluación (en Ajustes): al crear un producto la evaluación se elige sola según su fecha, y la app pregunta si eliges otra.',
      'Informes → «Análisis de resultados»: aprobados, distribución de calificaciones, criterios con peores resultados y comparación entre grupos, con valoración propia. Se descarga en PDF.',
      'Ficha de cada alumno/a (Alumnado → Ficha, o desde su nombre en el Resumen): gráfica de su evolución, nota de cada criterio en cada evaluación y datos de atención a la diversidad. La brecha y las adaptaciones se ponen solas en el informe de suspenso.',
      'Productos: botón «Hoja» para descargar en PDF una hoja con la lista de clase y los criterios, para apuntar a mano; y vista «Calendario» por semanas, con avisos si se juntan pruebas y qué queda sin corregir.'
    ] },
    { v: '2.0.12', fecha: '2026-12-16', cambios: [
      'Informe de suspenso: con «Alumnado suspenso» en el desplegable, «Descargar PDF» descarga un PDF por alumno/a, con su nombre en el archivo (informe_suspenso_Nombre_Apellidos_grupo_1evaluacion.pdf). Si el navegador pregunta si permites descargar varios archivos, acepta.'
    ] },
    { v: '2.0.11', fecha: '2026-12-16', cambios: [
      'Informe de suspenso: más frases rápidas para Observaciones. Para el alumno/a: Atención, Estudio, Práctica, Resolución de problemas, Pruebas y Respuestas (y Esfuerzo mejorada). Nuevo grupo «Orientaciones para la familia»: Rutina de estudio, Seguimiento, Hábitos y Lectura.'
    ] },
    { v: '2.0.10', fecha: '2026-12-16', cambios: [
      'Informe de suspenso: la casilla FIRMA de la tabla queda vacía (para firmar a mano). La firma escaneada del Perfil sale al final, entre el lugar y la fecha y «Fdo.:».'
    ] },
    { v: '2.0.9', fecha: '2026-12-16', cambios: [
      'Plan de recuperación: se quita la lista de puntos («el alumno/a debe:…»). Ahora el plan es solo el texto de evaluación continua y cómo recupera (Classroom/EVAGD, entrega de ejercicios y prueba escrita), que se puede cambiar en la pantalla del informe.'
    ] },
    { v: '2.0.8', fecha: '2026-12-16', cambios: [
      'La copia .json de cada curso lleva en el nombre el curso y el año (por ejemplo, copia_1_Bach_Matemáticas_Aplicadas_a_las_CC_SS_I_MCI_Curso_2026_27_fecha.json).',
      'Plan de recuperación: al final sale siempre, por defecto, el texto de evaluación continua y cómo recupera (Classroom/EVAGD, entrega de ejercicios y prueba escrita). Se puede cambiar en la pantalla del informe y volver al texto modelo.'
    ] },
    { v: '2.0.7', fecha: '2026-12-14', cambios: [
      'La pestaña «Instrumentos» pasa a llamarse «Productos», como en la terminología de Canarias: lo que hace o entrega el alumnado y sirve de evidencia. Los datos no cambian.',
      'Cada producto puede indicar los instrumentos de evaluación con los que se valora (rúbrica, lista de control, escala de valoración, observación sistemática, pauta de corrección, diario de clase u otro). Se ven en la lista de productos y, en el informe para familias, al pasar el ratón por la etiqueta del producto.'
    ] },
    { v: '2.0.6', fecha: '2026-12-14', cambios: [
      'Informes para familias: el desglose de cada criterio se ve ahora en etiquetas de colores, una por instrumento o producto, con su nota en un círculo y el color de su tramo (al pasar el ratón se ve la fecha).'
    ] },
    { v: '2.0.5', fecha: '2026-12-14', cambios: [
      'Informes para familias: debajo de cada criterio sale, en pequeño, la nota de cada instrumento o producto que lo evidencia (con su fecha), para ver de dónde sale la nota del criterio. En los tres cursos.'
    ] },
    { v: '2.0.4', fecha: '2026-12-14', cambios: [
      'Bachillerato: la calificación de la evaluación es como mínimo un 1, como pide Pincel Ekade. Si sale un 0, en Resumen aparece 1* (al pasar el ratón se ve la nota calculada).',
      'La vista previa del informe de suspenso sale centrada en la pantalla.',
      'Si en la localidad del informe se escribe «En …», la firma ya no repite «En En».'
    ] },
    { v: '2.0.3', fecha: '2026-12-14', cambios: [
      'Informe de suspenso: los criterios no superados salen sin la nota entre paréntesis y la calificación de la evaluación sale a secas (por ejemplo, 4 o IN).',
      'Nueva frase rápida para las observaciones: «Comportamiento infantil».'
    ] },
    { v: '2.0.2', fecha: '2026-12-14', cambios: [
      'El informe de suspenso y plan de recuperación se descarga directamente en PDF (con el mismo formato que el modelo del centro), además de en .odt editable. Ya no hace falta pasar por el .html.'
    ] },
    { v: '2.0.1', fecha: '2026-12-14', cambios: [
      'El informe de suspenso y plan de recuperación tiene ahora el mismo aspecto que el modelo del centro: Arial, títulos en negrita subrayados, una sola tabla con bordes negros, cabecera con el logo del centro y el de la Consejería, y la dirección del centro al pie.',
      'Los descriptores operativos salen ya del currículo, criterio a criterio: en «evaluados», los de todos los criterios de cada competencia; en «no superados», solo los de los criterios suspendidos. En Criterios se pueden cambiar.',
      'Perfil: nuevo campo «Dirección del centro» para ese pie (viene ya con la del IES).'
    ] },
    { v: '2.0', fecha: '2026-12-14', cambios: [
      'Informes → «Suspenso y plan de recuperación» (ESO y Bachillerato), según el modelo del centro: competencias y criterios evaluados y no superados con su nota, descriptores operativos, dificultades, observaciones con frases rápidas, plan de recuperación común al grupo, fecha y firma.',
      'Se descarga editable (.odt, se abre en Word y LibreOffice) o para imprimir o guardar en PDF (.html).',
      'Criterios: nuevo apartado para escribir una vez los descriptores operativos de cada competencia específica.'
    ] },
    { v: '1.9.1', fecha: '2026-12-12', cambios: [
      'Resumen (ESO y Bachillerato): debajo de la tabla, el porcentaje de aprobados y suspensos del grupo en esa evaluación.'
    ] },
    { v: '1.9', fecha: '2026-12-11', cambios: [
      'Bachillerato: la recuperación pertenece a la evaluación que recupera. Si es más alta, sustituye a las notas de esa evaluación; en las siguientes (acumulativa) cuenta como una nota más junto con las nuevas. Ejemplo: 4 en la 1.ª, recupera con 5 y saca 7 en la 2.ª → (5 + 7) / 2.'
    ] },
    { v: '1.8.1', fecha: '2026-12-10', cambios: [
      'Bachillerato: la categoría del instrumento es ahora un desplegable con todas las opciones (incluida «Recuperación») y «Otra…» para escribir una nueva.'
    ] },
    { v: '1.8', fecha: '2026-12-10', cambios: [
      'Bachillerato: nueva categoría de instrumento «Recuperación». En cada criterio, su nota solo sustituye a la nota calculada si es más alta; si es igual o más baja, no cambia nada. El procedimiento del grupo (media, moda…) no cambia.'
    ] },
    { v: '1.7.1', fecha: '2026-12-07', cambios: [
      'Resumen: los criterios superados frente al mínimo van en su propia columna («Superados»), para que la calificación no ocupe más ancho.'
    ] },
    { v: '1.7', fecha: '2026-12-07', cambios: [
      'Resumen: mínimo de criterios superados para aprobar (50 %–80 % de los trabajados, según la programación). Si no se llega, la evaluación queda suspendida y se indica en el Resumen y en el informe.',
      'Bachillerato: «Redondeo» pasa a llamarse «Aproximación» y se puede elegir redondeo o truncamiento.'
    ] },
    { v: '1.6', fecha: '2026-12-06', cambios: [
      'El año escolar (arriba a la izquierda) es ahora un desplegable: cambias de año sin salir.',
      'Al cambiar de curso se abre siempre la pestaña Resumen.'
    ] },
    { v: '1.5', fecha: '2026-12-05', cambios: [
      'Número de versión visible y esta lista de novedades.'
    ] },
    { v: '1.4', fecha: '2026-12-05', cambios: [
      'Informes con el logo del centro arriba a la derecha, el año escolar y la fecha.',
      'Evolución de la calificación en la 1.ª, 2.ª y 3.ª evaluación.',
      'Qué tiene que reforzar, con recomendaciones, y entregas pendientes.',
      'Pie con la atención a familias y la firma del docente (también escaneada).'
    ] },
    { v: '1.3', fecha: '2026-12-04', cambios: [
      'Perfil: tus datos, modo oscuro, tamaño de letra y qué se abre al entrar.',
      'Cierre de sesión por inactividad y cambio de contraseña desde la web.',
      'Copia de seguridad completa y espacio usado por cada curso.'
    ] },
    { v: '1.2', fecha: '2026-12-04', cambios: [
      'Años escolares: elegir el año al entrar y crear el siguiente copiando criterios y ajustes.',
      'Cursos nuevos de ESO o Bachillerato con los criterios de 15 materias del currículo de Canarias.',
      'Modo sin conexión con tus copias .json e icono de la aplicación.'
    ] },
    { v: '1.1', fecha: '2026-12-03', cambios: [
      'ESO: desempate manual de la calificación de la evaluación, en su propia columna del Resumen.',
      'El navegador ya no muestra versiones antiguas de los cursos.'
    ] },
    { v: '1.0', fecha: '2026-12-01', cambios: [
      'Una sola web con los tres cursos, login propio y datos cifrados en Firestore.'
    ] }
  ]
};
