# ArquiPlanos - Sistema Profesional de Fichas de Medición

**ArquiPlanos** es una aplicación web moderna diseñada para arquitectos, ingenieros y profesionales de la construcción. Permite registrar, gestionar y documentar técnicamente objetos en obra mediante la toma de dimensiones físicas, captura fotográfica y la generación de reportes técnicos profesionales en PDF.

---

## 🚀 Funcionamiento del Sistema

El sistema opera como un panel de control interactivo estructurado de la siguiente manera:

1. **Gestión Fotográfica:**
   * **Subida Flexible:** Permite arrastrar y soltar (Drag & Drop) imágenes o seleccionarlas desde el explorador de archivos.
   * **Cámara Integrada:** Utiliza la cámara del dispositivo para capturas de fotos en tiempo real en la obra.
   * **Herramientas de Edición:** Permite visualizar la foto en pantalla completa (Lightbox), rotar la imagen 90° en caso de orientación incorrecta, reemplazarla o eliminarla.

2. **Registro de Especificaciones Técnicas (Formulario):**
   * **Campos Opcionales e Independientes:** El formulario cuenta con campos independientes para **Largo**, **Ancho** y **Altura**. Al ser opcionales, eliminan restricciones rígidas permitiendo guardar fichas rápidas solo con título y foto.
   * **Unidades de Medida:** Soporta Metros ($m$), Centímetros ($cm$) y Metros Cuadrados ($m^2$).
   * **Cálculos Automáticos:** Realiza la estimación del Área Superficial ($m^2$ o $cm^2$) y el Volumen ($m^3$ o $cm^3$) en tiempo real a medida que se ingresan los valores.

3. **Colección de Objetos Guardados (CRUD con Paginación):**
   * **Persistencia Local:** Los datos se guardan de forma persistente en el navegador mediante `LocalStorage`, por lo que no se pierden al recargar la página.
   * **Paginación Dinámica:** Organiza la colección en páginas de 5 elementos para una navegación fluida y organizada.
   * **Acciones CRUD:** Permite editar cualquier objeto (cargando sus datos e imagen de vuelta al formulario) o eliminarlo de la colección.

4. **Generación de Reporte PDF Profesional:**
   * Genera un reporte técnico de toda la colección optimizando los espacios.
   * Organiza **2 objetos por página** en una maquetación de dos columnas: **Foto del objeto a la izquierda** (escalada y encuadrada proporcionalmente) y **Especificaciones técnicas a la derecha** en forma de tabla limpia.
   * Oculta parámetros no ingresados o muestra un indicador de "Sin medidas registradas".
   * Incluye numeración de páginas automática en el pie de página y encabezados institucionales.

---

## 🛠️ Herramientas y Tecnologías Utilizadas

La aplicación está construida sobre tecnologías web estándar de alto rendimiento, libre de frameworks pesados para garantizar portabilidad y carga instantánea:

* **HTML5:** Estructura semántica adaptada para accesibilidad y optimización SEO.
* **Vanilla CSS (CSS3):** Diseño moderno con una paleta de colores curada y armoniosa, efectos de cristal (glassmorphism), sombras suaves y diseño 100% responsivo para dispositivos móviles y computadoras.
* **Vanilla JavaScript (ES6+):** Lógica del cliente, manejo de estado de la aplicación, control de flujos de la cámara web, persistencia de datos local y cálculos interactivos.
* **jsPDF (v2.5.1):** Biblioteca de JavaScript para generar documentos PDF enriquecidos directamente en el cliente.
* **FontAwesome (v6.4.0):** Conjunto de iconos vectoriales modernos y estilizados para mejorar la interfaz visual del usuario.
* **Google Fonts (Inter & Outfit):** Tipografías modernas empleadas para mejorar la legibilidad y estética visual general.