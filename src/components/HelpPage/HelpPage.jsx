import { useContext } from "react";
import { DataContext } from "../../context/DataContext";
import styles from "./HelpPage.module.css";

const helpContent = {
  es: {
    intro:
      "Cuadernito es un cuaderno de listas para organizar tus tareas, compras, viajes o lo que necesites. No hace falta crear una cuenta: tus listas se guardan automáticamente en este navegador.",
    quickStartTitle: "Primeros pasos",
    quickStart: [
      "Entrá a tus listas con el ícono del cuaderno (arriba a la derecha) o con el botón «Empezar».",
      "Tocá «Lista nueva», elegí una plantilla o «Empezar desde cero».",
      "Escribí lo que quieras recordar en el campo de arriba y tocá la tecla Enter (Intro) o el botón +.",
      "Tocá el círculo de la derecha de cada ítem para marcarlo como hecho.",
      "Para cambiar el nombre de la lista, tocá el nombre y escribí el nuevo.",
    ],
    sections: [
      {
        title: "Listas",
        items: [
          {
            label: "Buscar y ordenar:",
            text: "En «Mis listas», tocá «Buscar lista» para buscar por nombre, ordenar por fecha, por completadas o por cantidad de ítems, y ocultar las listas terminadas.",
          },
          {
            label: "Borrar una lista:",
            text: "Tocá el ícono de papelera en la tarjeta de la lista. Si te arrepentís, tocá «Deshacer» en el aviso que aparece.",
          },
        ],
      },
      {
        title: "Ítems y categorías",
        items: [
          {
            label: "Editar un ítem:",
            text: "Tocá una vez el ítem, escribí el cambio y tocá Enter/Intro o fuera del cuadro.",
          },
          {
            label: "Marcar como hecho:",
            text: "Tocá el círculo de la derecha. Arriba de la lista ves cuántos ítems completaste.",
          },
          {
            label: "Ocultar los hechos:",
            text: "Tocá «Ocultar tildados» para ver solo lo que falta. Podés volver a mostrarlos cuando quieras.",
          },
          {
            label: "Mover un ítem:",
            text: "Arrastrá el ítem a otra categoría. En el celular, mantené presionado un instante y después arrastrá.",
          },
          {
            label: "Mover varios ítems:",
            text: "Mantené presionado un ítem para activar la selección y después tocá los demás para sumarlos. Abajo aparece una barra con «Mover a…» y «Eliminar». También podés usar «Seleccionar todo» o «Limpiar selección». Con teclado, enfocá un ítem y presioná Shift+Enter.",
          },
          {
            label: "Reordenar:",
            text: "Arrastrá los ítems o las categorías. Si usás teclado, enfocá el ítem o la categoría y usá las flechas arriba y abajo.",
          },
          {
            label: "Categorías:",
            text: "Son los grupos de colores. Si una categoría no tiene ítems, no se muestra. Tocá la etiqueta de una categoría para mover sus ítems a otra o crear una nueva; usá el lápiz para cambiarle el nombre o el color.",
          },
          {
            label: "Mostrar u ocultar categorías:",
            text: "Tocá la flecha de la cabecera para ocultar o mostrar los ítems de esa categoría.",
          },
        ],
      },
      {
        title: "Plantillas",
        items: [
          {
            label: "¿Qué son?",
            text: "Son modelos con categorías ya armadas para no empezar de cero. Al crear una lista podés elegir una plantilla incluida o una de tus plantillas.",
          },
          {
            label: "Qué guardan:",
            text: "Las plantillas guardan las categorías y sus colores, no los ítems. Los ítems los agregás en cada lista.",
          },
          {
            label: "Guardar una plantilla:",
            text: "Al final de la lista, en «Plantilla», tocá «Guardar plantilla». Le ponés un nombre, una descripción y un ícono.",
          },
          {
            label: "Actualizar una plantilla:",
            text: "Si la lista ya usa una plantilla tuya, tocá «Actualizar plantilla». Se guardan las categorías actuales para las próximas listas; las listas que ya existen no cambian.",
          },
          {
            label: "Guardar una copia:",
            text: "Si la lista ya usa una plantilla tuya y querés conservar la original, usá «Guardar nueva plantilla» y ponele otro nombre.",
          },
          {
            label: "Plantillas incluidas:",
            text: "Las que vienen con la app no se pueden modificar. Si querés cambiar una, guardala como plantilla nueva.",
          },
          {
            label: "Administrar tus plantillas:",
            text: "Al crear una lista, entrá en «Usar una plantilla» y en «Mis plantillas» podés editar el nombre, duplicar o eliminar una plantilla.",
          },
        ],
      },
      {
        title: "Preferencias y copia de seguridad",
        items: [
          {
            label: "Tema e idioma:",
            text: "Tocá el engranaje de «Preferencias» para cambiar los colores o el idioma.",
          },
          {
            label: "Copia de seguridad:",
            text: "En «Preferencias», «Exportar backup» guarda un archivo con todas tus listas y plantillas. «Importar backup» lo restaura. Es un archivo que podés guardar en tu computadora o en la nube.",
          },
          {
            label: "Importante:",
            text: "Tus datos quedan guardados en este navegador. Si borrás los datos del navegador o usás otro dispositivo, no aparecen solos. Exportá una copia cada tanto.",
          },
        ],
      },
    ],
    faq: [
      { q: "¿Necesito una cuenta?", a: "No. La app funciona sin registrarte." },
      { q: "¿Se guarda todo solo?", a: "Sí. Cada cambio se guarda automáticamente en este dispositivo." },
      { q: "¿Puedo usarla sin internet?", a: "Sí, si ya la abriste antes en este navegador. Si es la primera vez, necesitás conexión." },
      { q: "¿Cómo deshago un borrado?", a: "Cuando borrás ítems o listas aparece un aviso con «Deshacer». Tocalo antes de que desaparezca." },
      { q: "¿Por qué no veo una categoría?", a: "Porque no tiene ítems. Las categorías vacías se ocultan para mantener la lista ordenada." },
      { q: "¿Actualizar una plantilla cambia mis listas viejas?", a: "No. El cambio se usa cuando crees listas nuevas." },
    ],
  },
  en: {
    intro:
      "Cuadernito is a notebook of lists to organize your tasks, shopping, trips or anything you need. You don't need an account: your lists are saved automatically in this browser.",
    quickStartTitle: "Getting started",
    quickStart: [
      "Open your lists with the notebook icon (top right) or the “Get started” button.",
      "Tap “New list”, choose a template or “Start from scratch”.",
      "Type what you want to remember in the field at the top and press Enter or the + button.",
      "Tap the circle on the right of each item to mark it as done.",
      "To change the list name, tap the name and type the new one.",
    ],
    sections: [
      {
        title: "Lists",
        items: [
          {
            label: "Search and sort:",
            text: "In “My lists”, tap “Search list” to search by name, sort by date, by completed or by number of items, and hide finished lists.",
          },
          {
            label: "Delete a list:",
            text: "Tap the trash icon on the list card. If you change your mind, tap “Undo” in the notice that appears.",
          },
        ],
      },
      {
        title: "Items and categories",
        items: [
          {
            label: "Edit an item:",
            text: "Tap the item once, type the change and press Enter or tap outside the box.",
          },
          {
            label: "Mark as done:",
            text: "Tap the circle on the right. At the top of the list you can see how many items you have completed.",
          },
          {
            label: "Hide completed items:",
            text: "Tap “Hide checked” to see only what is left. You can show them again whenever you want.",
          },
          {
            label: "Move an item:",
            text: "Drag the item to another category. On a phone, press and hold it for a moment and then drag.",
          },
          {
            label: "Move several items:",
            text: "Press and hold an item to turn on selection, then tap the other items to add them. A bar appears at the bottom with “Move to…” and “Delete”. You can also use “Select all” or “Clear selection”. With a keyboard, focus an item and press Shift+Enter.",
          },
          {
            label: "Reorder:",
            text: "Drag items or categories. If you use a keyboard, focus the item or category and use the up and down arrows.",
          },
          {
            label: "Categories:",
            text: "They are the colored groups. If a category has no items, it is not shown. Tap a category tag to move its items to another category or create a new one; use the pencil to change its name or color.",
          },
          {
            label: "Show or hide categories:",
            text: "Tap the arrow in the header to hide or show the items in that category.",
          },
        ],
      },
      {
        title: "Templates",
        items: [
          {
            label: "What are they?",
            text: "They are models with categories already set up so you don't start from scratch. When creating a list you can choose a built-in template or one of your own.",
          },
          {
            label: "What they save:",
            text: "Templates save the categories and their colors, not the items. You add items to each list.",
          },
          {
            label: "Save a template:",
            text: "At the bottom of the list, under “Template”, tap “Save template”. Give it a name, a description and an icon.",
          },
          {
            label: "Update a template:",
            text: "If the list already uses one of your templates, tap “Update template”. The current categories are saved for future lists; lists that already exist do not change.",
          },
          {
            label: "Save a copy:",
            text: "If the list already uses one of your templates and you want to keep the original, use “Save as new template” and give it another name.",
          },
          {
            label: "Built-in templates:",
            text: "The ones that come with the app cannot be modified. If you want to change one, save it as a new template.",
          },
          {
            label: "Manage your templates:",
            text: "When creating a list, go to “Use a template” and then “My templates” to edit the name, duplicate or delete a template.",
          },
        ],
      },
      {
        title: "Settings and backup",
        items: [
          {
            label: "Theme and language:",
            text: "Tap the gear icon in “Settings” to change the colors or the language.",
          },
          {
            label: "Backup:",
            text: "In “Settings”, “Export backup” saves a file with all your lists and templates. “Import backup” restores it. You can keep that file on your computer or in the cloud.",
          },
          {
            label: "Important:",
            text: "Your data is saved in this browser. If you clear the browser data or use another device, it will not appear automatically. Export a backup from time to time.",
          },
        ],
      },
    ],
    faq: [
      { q: "Do I need an account?", a: "No. The app works without signing up." },
      { q: "Is everything saved automatically?", a: "Yes. Every change is saved automatically on this device." },
      { q: "Can I use it offline?", a: "Yes, if you have opened it before in this browser. If it is your first time, you need a connection." },
      { q: "How do I undo a deletion?", a: "When you delete items or lists, a notice appears with “Undo”. Tap it before it disappears." },
      { q: "Why can't I see a category?", a: "Because it has no items. Empty categories are hidden to keep the list tidy." },
      { q: "Does updating a template change my old lists?", a: "No. The change is used when you create new lists." },
    ],
  },
};

function HelpPage() {
  const { translations, userSettings } = useContext(DataContext);
  const lang = userSettings.language || "es";
  const t = translations[lang] || translations;
  const content = helpContent[lang] || helpContent.es;

  return (
    <div className={styles.container}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.helpTutorialTitle}</h2>
        <p className={styles.intro}>{content.intro}</p>
        <h3 className={styles.subsectionTitle}>{content.quickStartTitle}</h3>
        <ol className={styles.stepList}>
          {content.quickStart.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </section>

      {content.sections.map((section) => (
        <section key={section.title} className={styles.section}>
          <h2 className={styles.sectionTitle}>{section.title}</h2>
          <div className={styles.content}>
            {section.items.map((item, index) => (
              <p key={index}>
                <strong>{item.label}</strong> {item.text}
              </p>
            ))}
          </div>
        </section>
      ))}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.helpFAQTitle}</h2>
        <dl className={styles.faqList}>
          {content.faq.map((item, index) => (
            <div key={index} className={styles.faqItem}>
              <dt className={styles.faqQuestion}>{item.q}</dt>
              <dd className={styles.faqAnswer}>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.helpVersionTitle}</h2>
        <p className={styles.versionText}>Cuadernito App v1.0.0</p>
      </section>
    </div>
  );
}

export default HelpPage;
