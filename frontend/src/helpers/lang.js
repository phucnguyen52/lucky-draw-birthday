import { LANG_KEY } from '../utils/Constants.jsx';

export const getLang = () => localStorage.getItem(LANG_KEY) || 'vi';
export const saveLang = (l) => localStorage.setItem(LANG_KEY, l);
