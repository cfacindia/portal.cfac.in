"use client";
import React, { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';

export default function I18nProvider({ children }) {
  useEffect(() => {
    try {
      const savedLanguage = localStorage.getItem('cfac_language');
      if (savedLanguage && savedLanguage !== i18n.language) {
        i18n.changeLanguage(savedLanguage);
      }
    } catch {}
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}