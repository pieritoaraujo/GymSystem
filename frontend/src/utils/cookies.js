import Cookies from 'js-cookie';

const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refresh_token';

export const setTokenCookie = (token) => {
  Cookies.set(TOKEN_KEY, token, { expires: 7, sameSite: 'lax' });
};

export const getTokenCookie = () => {
  return Cookies.get(TOKEN_KEY);
};

export const removeTokenCookie = () => {
  Cookies.remove(TOKEN_KEY);
};

export const setRefreshTokenCookie = (refreshToken) => {
  Cookies.set(REFRESH_TOKEN_KEY, refreshToken, { expires: 7, sameSite: 'lax' });
};

export const getRefreshTokenCookie = () => {
  return Cookies.get(REFRESH_TOKEN_KEY);
};

export const removeRefreshTokenCookie = () => {
  Cookies.remove(REFRESH_TOKEN_KEY);
};
