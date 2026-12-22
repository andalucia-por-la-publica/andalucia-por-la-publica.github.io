# andalucia-por-la-publica
Págian web de la Asamblea Andaluza por la Educación Pública

## Calendario colaborativo

La página de inicio muestra un calendario de fechas relevantes para la educación pública. Cualquiera puede proponer fechas con un formulario de Google; las propuestas solo se publican cuando alguien de la asamblea las aprueba.

### Montaje (una sola vez)

1. Crea un **formulario de Google** con estas preguntas (el texto debe empezar por la palabra indicada; el orden da igual):
   - `Título` (respuesta corta, obligatoria)
   - `Fecha` (tipo fecha, obligatoria)
   - `Hora` (tipo hora, opcional)
   - `Provincia` (desplegable: Almería, Cádiz, Córdoba, Granada, Huelva, Jaén, Málaga, Sevilla, Toda Andalucía, Online)
   - `Lugar` (respuesta corta, opcional)
   - `Enlace` (respuesta corta, opcional)
   - `Descripción` (párrafo, opcional)
2. En la pestaña *Respuestas* del formulario, pulsa el icono de Hojas de cálculo para vincularlo a una hoja.
3. En la hoja, añade una última columna con la cabecera `Aprobado`.
4. En la hoja: *Archivo > Compartir > Publicar en la Web*, elige la pestaña de respuestas y el formato **CSV**, y copia el enlace.
5. En `js/calendario.js`, rellena `csvUrl` con ese enlace y `formUrl` con el enlace público del formulario ("Enviar" > icono de enlace).

La sección está oculta en `index.html` (atributo `hidden` en `<section id="calendario">`); quítalo para publicarla. Mientras `csvUrl` esté vacío, el calendario muestra unas fechas de ejemplo (marcadas como "(ejemplo)") y el botón de proponer apunta a `#`. Al rellenar `csvUrl` se usan las fechas reales; conviene borrar entonces la función `eventosDeEjemplo`.

### Moderación

Una fecha aparece en la web cuando su fila tiene `sí` (o `x`) en la columna `Aprobado`. Para quitarla, borra ese valor. Las fechas pasadas dejan de mostrarse solas. La web puede tardar unos minutos en reflejar los cambios (Google actualiza el CSV publicado cada cierto tiempo).
