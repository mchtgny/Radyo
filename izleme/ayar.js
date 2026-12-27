// Client ID herkese açık bir değerdir; Client Secret buraya ASLA yazılmaz.
export const CLIENT_ID = '652893354933-haf2sdb1ek9bd9lqq39ooecf2ri4v507.apps.googleusercontent.com';
export const PROJE_NO = '652893354933';
export const IZIN = 'https://www.googleapis.com/auth/youtube.readonly';
// Google Cloud'daki değerlerle harfi harfine aynı olmalı (sondaki / dahil).
export const ORIGIN = location.origin;
export const REDIRECT_URI = location.origin + location.pathname.replace(/index\.html$/, '');
export const API_AC = `https://console.cloud.google.com/apis/library/youtube.googleapis.com?project=${PROJE_NO}`;
export const ISTEMCI_AYAR = `https://console.cloud.google.com/auth/clients?project=${PROJE_NO}`;
