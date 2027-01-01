/* Calendario escolar del centro, por año escolar (clave «aaaa/aa», como en el nombre del año de APP Notas: «Curso 2026/27»).
   Sale en la pestaña Calendario de cada curso y propone las fechas de Ajustes → Fechas de cada evaluación.
   Cada día: [fecha o [desde, hasta], tipo, texto]. Tipos: inicio, festivo, vacaciones, libre, nolectivo,
   informativa, evaluacion, familias, notas.
   ini2 / ini3: primer día de clase de la 2.ª y la 3.ª evaluación.
   Para un año nuevo: añadir otra entrada con su clave. */
window.CAL_ESCOLAR = {
  '2026/27': {
    ini2: '2027-01-11', ini3: '2027-03-29',
    dias: [
      ['2026-09-10', 'inicio', 'Inicio de las clases'],
      ['2026-09-16', 'inicio', 'Inicio de las clases'],
      ['2026-09-23', 'familias', 'Reunión con las familias'],
      [['2026-10-05', '2026-10-07'], 'informativa', 'Evaluación informativa'],
      ['2026-10-12', 'festivo', 'Día festivo (Fiesta Nacional)'],
      ['2026-10-14', 'familias', 'Reunión con las familias'],
      ['2026-11-02', 'festivo', 'Día festivo'],
      ['2026-11-10', 'familias', 'Reunión con las familias'],
      ['2026-11-25', 'familias', 'Reunión con las familias'],
      ['2026-11-30', 'festivo', 'Día festivo'],
      ['2026-12-07', 'nolectivo', 'Día del Estudiante y del Enseñante'],
      ['2026-12-08', 'festivo', 'Día festivo (Inmaculada Concepción)'],
      [['2026-12-14', '2026-12-16'], 'evaluacion', 'Sesiones de evaluación'],
      ['2026-12-17', 'notas', 'Entrega de calificaciones a las familias'],
      [['2026-12-23', '2027-01-08'], 'vacaciones', 'Vacaciones de Navidad'],
      ['2027-01-25', 'familias', 'Reunión con las familias'],
      [['2027-02-08', '2027-02-09'], 'libre', 'Día de libre disposición'],
      ['2027-02-17', 'familias', 'Reunión con las familias'],
      ['2027-03-08', 'evaluacion', 'Sesión de evaluación'],
      [['2027-03-15', '2027-03-16'], 'evaluacion', 'Sesiones de evaluación'],
      ['2027-03-18', 'notas', 'Entrega de calificaciones a las familias'],
      [['2027-03-22', '2027-03-26'], 'vacaciones', 'Vacaciones de Semana Santa'],
      ['2027-04-12', 'familias', 'Reunión con las familias'],
      ['2027-04-23', 'libre', 'Día de libre disposición'],
      ['2027-04-26', 'libre', 'Día de libre disposición'],
      ['2027-04-27', 'festivo', 'Día festivo'],
      ['2027-05-03', 'familias', 'Reunión con las familias'],
      ['2027-05-13', 'evaluacion', 'Evaluación final ordinaria de 2.º Bachillerato'],
      ['2027-05-14', 'notas', 'Entrega de calificaciones de 2.º Bachillerato'],
      ['2027-05-24', 'familias', 'Reunión con las familias'],
      ['2027-05-26', 'evaluacion', 'Evaluación de 2.º de Ciclos Formativos de Grado Superior'],
      ['2027-06-10', 'evaluacion', 'Sesión de evaluación'],
      ['2027-06-11', 'notas', 'Entrega de calificaciones a las familias'],
      [['2027-06-16', '2027-06-17'], 'evaluacion', 'Evaluación final de ESO y ciclos de FP'],
      ['2027-06-21', 'notas', 'Entrega de calificaciones de ESO y FP'],
      ['2027-06-22', 'evaluacion', 'Evaluación extraordinaria de 1.º Bachillerato'],
      ['2027-06-23', 'notas', 'Entrega de calificaciones de la evaluación extraordinaria de 1.º Bachillerato']
    ]
  }
};
