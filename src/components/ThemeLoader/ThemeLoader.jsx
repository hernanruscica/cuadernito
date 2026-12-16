import { useEffect, useContext } from "react";
import { DataContext } from "../../context/DataContext";

// Theme stylesheets are bundled (hashed assets), so they work offline as part of the PWA precache.
const themeUrls = import.meta.glob('../../themes/*.css', {
  query: '?url',
  import: 'default',
  eager: true,
});

function getThemeUrl(themeName) {
  const fileName = `${String(themeName || 'default').toLowerCase()}_theme.css`;
  const key = Object.keys(themeUrls).find((path) => path.endsWith(`/${fileName}`));
  return key ? themeUrls[key] : null;
}

function ThemeLoader() {
  const { userSettings, themes, isDataLoaded } = useContext(DataContext);

  useEffect(() => {
    if (!isDataLoaded) return;

    const currentTheme = themes.find((theme) => String(theme.id) === String(userSettings.themeId)) || themes[0];
    const href = getThemeUrl(currentTheme?.name);
    if (!href) return;

    let link = document.getElementById('theme-stylesheet');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.type = 'text/css';
      link.id = 'theme-stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) {
      link.setAttribute('href', href);
    }
  }, [userSettings.themeId, themes, isDataLoaded]);

  return null;
}

export default ThemeLoader;
