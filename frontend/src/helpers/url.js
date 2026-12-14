import { BASE_URL } from '../utils/Constants.jsx';

export const img = (f) => (f ? `${BASE_URL}/uploads/images/${f}` : null);
export const snd = (f) => (f ? `${BASE_URL}/uploads/sounds/${f}` : null);
