export const origin = "https://alvarezjose.me";
export const github = "https://github.com/alvar3zjos3";
export const instagram = "https://www.instagram.com/alvarez_jos3/";
export const bio =
  "Desarrollo aplicaciones web, administro servidores Linux e integro sistemas multimedia. También automatizo tareas con scripts y GitHub Actions.";
export const specialties = [
  "Desarrollo web",
  "Administración de servidores Linux",
  "Integración de sistemas multimedia",
  "Automatización",
];
export const toolkit = [
  {
    name: "Programación",
    icon: "code",
    tools: [
      "JavaScript",
      "TypeScript",
      "Python",
      "PHP",
      "Java",
      "C",
      "C++",
      "CMake",
    ],
  },
  {
    name: "Desarrollo web",
    icon: "web",
    tools: [
      "HTML5",
      "CSS3",
      "Tailwind CSS",
      "React",
      "Vue.js",
      "Angular",
      "Node.js",
    ],
  },
  {
    name: "Bases de datos",
    icon: "data",
    tools: ["MySQL", "PostgreSQL", "MongoDB", "Oracle", "Redis", "Firebase"],
  },
  {
    name: "Servidores y nube",
    icon: "server",
    tools: [
      "Linux",
      "Ubuntu",
      "Debian",
      "Docker",
      "Nginx",
      "AWS",
      "Azure",
      "Google Cloud",
    ],
  },
  {
    name: "Automatización y versiones",
    icon: "terminal",
    tools: ["Bash", "PowerShell", "Git", "GitHub", "GitHub Actions"],
  },
  {
    name: "Multimedia",
    icon: "film",
    tools: ["Premiere Pro", "After Effects", "DaVinci Resolve"],
  },
];
export const projects = [
  {
    slug: "dev-readme-contributions",
    title: "Dev Readme Contributions",
    type: "Aplicación web",
    stack: ["TypeScript", "SVG", "Vercel", "GitHub API"],
    url: "https://dev-readme-contributions.vercel.app/generador",
    link: "Abrir el editor",
    summary:
      "Un editor visual para convertir tu actividad de GitHub en tarjetas, calendarios y paneles para tu perfil.",
    challenge:
      "Quería mostrar mi actividad en el README y poder cambiar la composición sin tener que editar una URL para cada ajuste.",
    solution:
      "Construí un editor con vista previa y un lienzo donde se pueden mover y redimensionar los elementos. Una misma consulta de contribuciones da forma a un calendario anual, a una gráfica o a una tarjeta de rachas.",
    detail:
      "El editor genera el código para pegar en el README. Un enlace editable permite recuperar el diseño y, para trabajar desde varios dispositivos, se pueden sincronizar los proyectos en un repositorio privado de GitHub.",
    example:
      "Prueba a elegir un calendario anual, cambia el periodo y compara el resultado con una tarjeta de rachas antes de copiar el código Markdown.",
  },
  {
    slug: "dev-readme-stats",
    title: "Dev Readme Stats",
    type: "API de visualización",
    stack: ["JavaScript", "Node.js", "SVG", "Vercel"],
    url: "https://dev-readme-stats.vercel.app/api?username=alvar3zjos3&theme=default",
    link: "Ver mi tarjeta",
    summary:
      "Una API que transforma las estadísticas de GitHub y WakaTime en imágenes SVG para el README.",
    challenge:
      "Un perfil de GitHub admite imágenes, pero no permite ejecutar un panel interactivo. Necesitaba que los datos y la composición viajaran juntos en un formato que se pudiera insertar en Markdown.",
    solution:
      "La API interpreta los parámetros de una URL, consulta la fuente de datos y dibuja el resultado en SVG. Hay tarjetas para estadísticas, lenguajes, repositorios, gists y tiempo de programación.",
    detail:
      "La caché reduce las peticiones a GitHub. Al elegir esta vía, las cifras pueden tardar en reflejar un cambio. Para controlar el momento de actualización también desarrollé una Action que guarda la imagen en el propio repositorio.",
    example:
      "Abre mi tarjeta y cambia el valor de username en la dirección por tu usuario de GitHub. La misma URL se puede usar como imagen en un README.",
  },
  {
    slug: "dev-readme-stats-action",
    title: "Dev Readme Stats Action",
    type: "Automatización",
    stack: ["GitHub Actions", "JavaScript", "YAML", "SVG"],
    summary:
      "Una acción de GitHub para generar tarjetas de estadísticas y guardar cada actualización en Git.",
    challenge:
      "Al enlazar una imagen dinámica, el perfil depende de que el servicio responda en el momento de la consulta. Quería poder elegir cuándo generar las tarjetas y conservar la última versión válida.",
    solution:
      "Integré el motor de Dev Readme Stats en un flujo de GitHub Actions. El flujo puede arrancar a mano o en un horario definido, generar los SVG y dejar los archivos disponibles para su revisión.",
    detail:
      "Separé la generación del paso de publicación. El flujo decide si conserva las imágenes como artefactos o si guarda los cambios en el repositorio. Solo este último paso necesita permiso de escritura.",
    example:
      "El ejemplo del repositorio genera una tarjeta y la guarda como artefacto. Es una forma de revisar el resultado antes de añadirlo al perfil.",
  },
  {
    slug: "likes-de-tiktok",
    repo: "Eliminador-de-likes-TikTok",
    title: "Gestor de Me gusta",
    type: "Extensión de Chrome",
    stack: ["JavaScript", "Chrome", "JSON", "CSV"],
    summary:
      "Una extensión para filtrar y retirar Me gusta de TikTok con controles de pausa y un informe descargable.",
    challenge:
      "Revisar una lista larga de vídeos uno por uno dificulta llevar la cuenta de lo que se ha cambiado. Quería poder limitar la selección y saber si alguna operación fallaba.",
    solution:
      "La extensión trabaja en la pestaña de TikTok de la persona que la usa. Permite filtrar por palabras clave, configurar el intervalo entre operaciones y pausar o reanudar el proceso desde un panel.",
    detail:
      "El panel distingue los vídeos revisados, los cambios realizados y los errores. Al terminar, un informe en JSON o CSV deja constancia del resultado de cada operación.",
    example:
      "Consulta las opciones de filtrado y el formato del informe en el repositorio. Retirar un Me gusta cambia la cuenta de TikTok y no se deshace al desinstalar la extensión.",
  },
];
export const projectPath = (project) => "/proyectos/" + project.slug;
export const source = (project) =>
  github + "/" + (project.repo ?? project.slug);
