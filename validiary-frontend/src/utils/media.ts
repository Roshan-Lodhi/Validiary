export const isPdfUrl = (url?: string | null): boolean => {
  if (!url) return false;
  const cleanUrl = url.toLowerCase().split('?')[0];
  return cleanUrl.endsWith('.pdf') || cleanUrl.includes('/raw/upload/');
};
