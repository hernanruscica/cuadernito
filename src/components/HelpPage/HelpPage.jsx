import { useContext } from "react";
import { DataContext } from "../../context/DataContext";
import styles from "./HelpPage.module.css";

function HelpPage() {
  const { translations, userSettings } = useContext(DataContext);
  const lang = userSettings.language || "es";
  const t = translations[lang] || translations;

  return (
    <div className={styles.container}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.helpTutorialTitle}</h2>
        <div className={styles.content}>
          {lang === "es" ? (
            <>
              <p><strong>Crear una lista:</strong> Presioná el botón "Nueva lista" en la pantalla de listas y elegí una plantilla o empezá desde cero.</p>
              <p><strong>Agregar items:</strong> Dentro de una lista, escribí el nombre del item y presioná Enter o el botón +.</p>
              <p><strong>Editar items:</strong> Hacé clic en un item para seleccionarlo; usá el lápiz para editar su nombre o la papelera para eliminarlo.</p>
              <p><strong>Reordenar:</strong> Arrastrá los items desde el ícono de arrastre (☰) para cambiar su orden.</p>
              <p><strong>Categorías:</strong> Arrastrá una categoría desde su cabecera para reordenarla. Tocá la cabecera para editar, crear o borrar categorías. Las categorías sin items no se muestran.</p>
              <p><strong>Mover varios items:</strong> Seleccioná varios items con un clic y arrastrá uno de los seleccionados desde su ícono de arrastre (☰) para moverlos juntos a otra categoría.</p>
              <p><strong>Eliminar:</strong> Usá la papelera del item seleccionado, o eliminá la lista desde el botón de papelera en «Mis listas».</p>
            </>
          ) : (
            <>
              <p><strong>Create a list:</strong> Press the "New list" button on the lists screen and choose a template or start from scratch.</p>
              <p><strong>Add items:</strong> Inside a list, type the item name and press Enter or the + button.</p>
              <p><strong>Edit items:</strong> Click an item to select it; use the pencil to edit its name or the trash button to delete it.</p>
              <p><strong>Reorder:</strong> Drag items by the drag handle (☰) to change their order.</p>
              <p><strong>Categories:</strong> Drag a category by its header to reorder it. Tap a header to edit, create or delete categories. Categories without items are hidden.</p>
              <p><strong>Move several items:</strong> Select multiple items with a click and drag one of the selected items by its drag handle (☰) to move them together to another category.</p>
              <p><strong>Delete:</strong> Use the trash button of the selected item, or delete a list from the trash button in “My lists”.</p>
            </>
          )}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.helpFAQTitle}</h2>
        <div className={styles.content}>
          {lang === "es" ? (
            <>
              <p><strong>¿Cómo cambio el tema?</strong> Andá a Ajustes (engranaje) en la barra inferior y seleccioná un tema.</p>
              <p><strong>¿Cómo cambio el idioma?</strong> En Ajustes podés cambiar entre Español e Inglés.</p>
              <p><strong>¿Se guardan mis datos?</strong> Sí, todo se guarda automáticamente en tu navegador (IndexedDB). Podés exportar o importar una copia de seguridad desde Preferencias.</p>
              <p><strong>¿Puedo usar plantillas?</strong> Sí, al crear una lista nueva podés elegir entre varias plantillas.</p>
            </>
          ) : (
            <>
              <p><strong>How do I change the theme?</strong> Go to Settings (gear icon) in the bottom bar and select a theme.</p>
              <p><strong>How do I change the language?</strong> In Settings you can switch between English and Spanish.</p>
              <p><strong>Is my data saved?</strong> Yes, everything is saved automatically in your browser (IndexedDB). You can export or import a backup from Settings.</p>
              <p><strong>Can I use templates?</strong> Yes, when creating a new list you can choose from several templates.</p>
            </>
          )}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.helpVersionTitle}</h2>
        <p className={styles.versionText}>Cuadernito App v1.0.0</p>
      </section>
    </div>
  );
}

export default HelpPage;
