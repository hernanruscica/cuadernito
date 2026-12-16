import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";

import { DataContext } from '../../context/DataContext';

import { GetNewName } from "../../utils/GetNewName";
import MiniList from "../MiniList/MiniList";
import styles from './Home.module.css';
import SearchNavBar from "../SearchNavBar/SearchNavBar";
import AddListButton from '../AddListButton/AddListButton';
import ModalSelectTemplate from '../ModalSelectTemplate/ModalSelectTemplate';

import plantillas from '../../plantillas.json';
import supermercadoCat from '../../supermercado-categorias.json';
import viajeCat from '../../viaje-categorias.json';
import tareasDiariasCat from '../../tareas-diarias-categorias.json';
import proyectoCat from '../../proyecto-categorias.json';
import limpiezaHogarCat from '../../limpieza-hogar-categorias.json';
import estudioCat from '../../estudio-categorias.json';
import eventoCat from '../../evento-categorias.json';
import mudanzaCat from '../../mudanza-categorias.json';
import oficinaCat from '../../oficina-categorias.json';
import habitosSaludCat from '../../habitos-salud-categorias.json';

const categoryFiles = {
  'supermercado-categorias.json': supermercadoCat,
  'viaje-categorias.json': viajeCat,
  'tareas-diarias-categorias.json': tareasDiariasCat,
  'proyecto-categorias.json': proyectoCat,
  'limpieza-hogar-categorias.json': limpiezaHogarCat,
  'estudio-categorias.json': estudioCat,
  'evento-categorias.json': eventoCat,
  'mudanza-categorias.json': mudanzaCat,
  'oficina-categorias.json': oficinaCat,
  'habitos-salud-categorias.json': habitosSaludCat,
};

import { ModalConfirm } from "../MyModals/ModalConfirm";
import { getListStats } from "../../utils/listStats";

function Home() {
  const { lists, addList, deleteListFromContext, translations, addToast, addUndoToast, userSettings } = useContext(DataContext);
  const navigate = useNavigate();
  const [searchInputText, setSearchInputText] = useState('');
  const [sortKey, setSortKey] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [hideCompleted, setHideCompleted] = useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const filteredLists = lists.filter((list) => {
    if (!(list.name || '').toLowerCase().includes(searchInputText)) return false;
    if (hideCompleted && getListStats(list).isComplete) return false;
    return true;
  });

  const sortedLists = [...filteredLists].sort((a, b) => {
    let diff = 0;
    if (sortKey === 'createdAt') {
      diff = String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    } else if (sortKey === 'completion') {
      diff = getListStats(a).percent - getListStats(b).percent;
    } else if (sortKey === 'items') {
      diff = getListStats(a).total - getListStats(b).total;
    }
    if (diff === 0) {
      diff = String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    }
    return sortDirection === 'desc' ? -diff : diff;
  });

  const handleSortChange = (nextKey) => {
    if (nextKey === sortKey) {
      setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(nextKey);
      setSortDirection('desc');
    }
  };

  const handleAddNewList = (e) => {
    e.preventDefault();
    setShowTemplateModal(true);
  };

  const buildUniqueName = (baseName) => GetNewName(baseName, lists.map(list => list.name), 99);

  const handleStartFromScratch = async () => {
    const lang = userSettings.language || 'es';
    const genericTpl = plantillas[0];
    const baseName = lang === 'en' ? genericTpl.defaultNameEn : genericTpl.defaultName;
    const newName = buildUniqueName(baseName);
    if (newName === -1) {
      addToast(translations.toastNameRepeat);
      return;
    }
    try {
      const newList = await addList({ name: newName, templateId: null, categories: [] });
      addToast(translations.toastNewList);
      navigate(`/lists/${newList.id}`);
    } catch (error) {
      console.error('No se pudo crear la lista:', error);
      addToast(translations.toastListCreateError);
    }
  };

  const handleSelectTemplate = async (tpl) => {
    const lang = userSettings.language || 'es';
    const baseName = lang === 'en' ? (tpl.defaultNameEn || tpl.nameEn) : (tpl.defaultName || tpl.name);
    const newName = buildUniqueName(baseName);
    if (newName === -1) {
      addToast(translations.toastNameRepeat);
      return;
    }

    let categories = [];
    if (Array.isArray(tpl.categories) && tpl.categories.length > 0) {
      categories = tpl.categories.map(cat => ({ ...cat }));
    } else if (tpl.filename) {
      const rawCategories = categoryFiles[tpl.filename] || [];
      categories = rawCategories.map(cat => ({ ...cat }));
    }

    try {
      const newList = await addList({
        name: newName,
        templateId: tpl.id ?? null,
        categories,
      });
      addToast(translations.toastNewList);
      navigate(`/lists/${newList.id}`);
    } catch (error) {
      console.error('No se pudo crear la lista desde la plantilla:', error);
      addToast(translations.toastListCreateError);
    }
  };

  const handleChangeInputText = (e) => {
    const inputValue = e.target.value.toLowerCase();
    setSearchInputText(inputValue);
  };

  const handleConfirmDelete = async () => {
    if (deleteCandidate) {
      try {
        const result = await deleteListFromContext(deleteCandidate.id);
        if (result?.undo) {
          addUndoToast(translations.toastListDeleted, result.undo);
        } else {
          addToast(translations.toastListDeleted);
        }
      } catch (error) {
        console.error('No se pudo eliminar la lista:', error);
      }
    }
    setDeleteCandidate(null);
  };

  const handleCancelDelete = () => {
    setDeleteCandidate(null);
  };

  return (
    <div className={styles.MiniListContainer}>
      <ModalConfirm
        isOpen={!!deleteCandidate}
        onClose={handleCancelDelete}
        itemName={deleteCandidate?.name || ''}
        title={translations.deleteListConfirmMsg}
        yesText={translations.deleteListYesText}
        notText={translations.deleteListNotText}
        onClickNot={handleCancelDelete}
        onClickYes={handleConfirmDelete}
        danger
      />

      <ModalSelectTemplate
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        onStartFromScratch={handleStartFromScratch}
        onSelectTemplate={handleSelectTemplate}
      />
      <SearchNavBar
        value={searchInputText}
        onChange={handleChangeInputText}
        listsQty={sortedLists.length}
        sortKey={sortKey}
        sortDirection={sortDirection}
        onSortChange={handleSortChange}
        hideCompleted={hideCompleted}
        onToggleHideCompleted={() => setHideCompleted((prev) => !prev)}
      />
      <AddListButton
        textNewList={translations.listName}
        onClick={handleAddNewList} />

      {sortedLists.map((list) => {
        const stats = getListStats(list);
        const summary = translations.listCreatedLabel
          .replace('{date}', list.createdDate);
        const counts = translations.listCountsLabel
          .replace('{items}', String(stats.total))
          .replace('{categories}', String(stats.categories));
        const progress = translations.listProgressLabel
          .replace('{done}', String(stats.done))
          .replace('{total}', String(stats.total))
          .replace('{percent}', String(stats.percent));

        return (
          <MiniList
            id={list.id}
            key={list.id}
            summary={summary}
            counts={counts}
            progress={progress}
            isComplete={stats.isComplete}
            completeLabel={translations.listCompleteBadge}
            incompleteLabel={translations.listIncompleteBadge}
            onDelete={() => setDeleteCandidate(list)}
            deleteLabel={translations.rowButtonDeleteList}
          >
            <span>{list.name}</span>
          </MiniList>
        );
      })}
    </div>
  );
}

export default Home;
