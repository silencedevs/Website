import texts from '../../data/interface.json';

// The words of the menu and the loader, copied from SilenceScripts.
export const getInterface = (language: string) => texts[language as keyof typeof texts];
