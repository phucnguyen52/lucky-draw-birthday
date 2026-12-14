import { TOKEN_KEY, USER_KEY } from '../utils/Constants.jsx';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setAuth = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};
export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};
