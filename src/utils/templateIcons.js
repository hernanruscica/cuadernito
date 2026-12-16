import {
  FiFileText,
  FiShoppingCart,
  FiBriefcase,
  FiCheckSquare,
  FiCode,
  FiHome,
  FiBook,
  FiSun,
  FiTruck,
  FiUsers,
  FiHeart,
} from 'react-icons/fi';

export const TEMPLATE_ICON_OPTIONS = [
  { key: 'list', icon: FiFileText },
  { key: 'shopping-cart', icon: FiShoppingCart },
  { key: 'suitcase', icon: FiBriefcase },
  { key: 'checklist', icon: FiCheckSquare },
  { key: 'code', icon: FiCode },
  { key: 'home', icon: FiHome },
  { key: 'book', icon: FiBook },
  { key: 'party', icon: FiSun },
  { key: 'truck', icon: FiTruck },
  { key: 'office', icon: FiUsers },
  { key: 'health', icon: FiHeart },
];

const iconMap = Object.fromEntries(TEMPLATE_ICON_OPTIONS.map(({ key, icon }) => [key, icon]));

export const getTemplateIcon = (key) => iconMap[key] || FiFileText;
