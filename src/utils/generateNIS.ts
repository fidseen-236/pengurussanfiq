export const generateNIS = (totalSantri: number): string => {
  const year = new Date().getFullYear().toString().slice(-2);
  const familyNum = (totalSantri + 1).toString().padStart(4, '0');
  return `1992${year}${familyNum}`;
};
