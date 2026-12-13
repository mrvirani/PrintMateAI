import React from 'react';
import { SupportedLanguage } from './languages/LanguageContext';
import { AppTranslations } from './languages/types';
import { ThemeMode } from '../theme';
import { MoonIcon, SunIcon, DisplayIcon } from '../components/ui/Icons';

export type ActivePicker = 'none' | 'language' | 'appearance' | 'material' | 'infill' | 'printer';

export interface PickerOptionItem {
  key: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  isSelected: boolean;
  onSelect: () => void;
}

export interface MaterialOptionDef {
  key: string;
  title: string;
  getSubtitle: (t: AppTranslations) => string;
}

export const MATERIAL_DEFINITIONS: MaterialOptionDef[] = [
  { key: 'PLA', title: 'PLA', getSubtitle: (t) => t.settings.plaSub },
  { key: 'PETG', title: 'PETG', getSubtitle: (t) => t.settings.petgSub },
  { key: 'ABS', title: 'ABS', getSubtitle: (t) => t.settings.absSub },
  { key: 'TPU', title: 'TPU', getSubtitle: (t) => t.settings.tpuSub },
  { key: 'PA-CF', title: 'PA-CF', getSubtitle: (t) => t.settings.pacfSub },
];

export interface InfillOptionDef {
  value: number;
  getTitle: (value: number) => string;
  getSubtitle: (t: AppTranslations) => string;
}

export const INFILL_DEFINITIONS: InfillOptionDef[] = [
  { value: 15, getTitle: (v) => `${v}%`, getSubtitle: (t) => t.settings.infill15Sub },
  { value: 20, getTitle: (v) => `${v}%`, getSubtitle: (t) => t.settings.infill20Sub },
  { value: 25, getTitle: (v) => `${v}%`, getSubtitle: (t) => t.settings.infill25Sub },
  { value: 40, getTitle: (v) => `${v}%`, getSubtitle: (t) => t.settings.infill40Sub },
  { value: 100, getTitle: (v) => `${v}%`, getSubtitle: (t) => t.settings.infill100Sub },
];

export interface PrinterOptionDef {
  key: string;
  title: string;
  getSubtitle: (t: AppTranslations) => string;
}

export const PRINTER_DEFINITIONS: PrinterOptionDef[] = [
  { key: 'Bambu Lab P1S', title: 'Bambu Lab P1S', getSubtitle: (t) => t.settings.bambuP1sSub },
  { key: 'Creality Ender-3 V3', title: 'Creality Ender-3 V3', getSubtitle: (t) => t.settings.ender3Sub },
  { key: 'Prusa MK4S', title: 'Prusa MK4S', getSubtitle: (t) => t.settings.prusaMk4Sub },
];

export function buildLanguageOptions(
  currentLanguage: SupportedLanguage,
  onSelectLanguage: (lang: SupportedLanguage) => void,
  t: AppTranslations,
): PickerOptionItem[] {
  return [
    {
      key: 'en',
      title: t.settings.english,
      subtitle: t.settings.englishSub,
      isSelected: currentLanguage === 'en',
      onSelect: () => onSelectLanguage('en'),
    },
    {
      key: 'hi',
      title: t.settings.hindi,
      subtitle: t.settings.hindiSub,
      isSelected: currentLanguage === 'hi',
      onSelect: () => onSelectLanguage('hi'),
    },
    {
      key: 'gu',
      title: t.settings.gujarati,
      subtitle: t.settings.gujaratiSub,
      isSelected: currentLanguage === 'gu',
      onSelect: () => onSelectLanguage('gu'),
    },
  ];
}

export function buildAppearanceOptions(
  themeMode: ThemeMode,
  onSelectThemeMode: (mode: ThemeMode) => void,
  t: AppTranslations,
  accentColor: string,
  mutedColor: string,
): PickerOptionItem[] {
  return [
    {
      key: 'dark',
      title: t.settings.darkMode,
      subtitle: t.settings.darkModeDesc,
      icon: <MoonIcon color={themeMode === 'dark' ? accentColor : mutedColor} size={18} />,
      isSelected: themeMode === 'dark',
      onSelect: () => onSelectThemeMode('dark'),
    },
    {
      key: 'light',
      title: t.settings.lightMode,
      subtitle: t.settings.lightModeDesc,
      icon: <SunIcon color={themeMode === 'light' ? accentColor : mutedColor} size={18} />,
      isSelected: themeMode === 'light',
      onSelect: () => onSelectThemeMode('light'),
    },
    {
      key: 'system',
      title: t.settings.systemMode,
      subtitle: t.settings.systemModeDesc,
      icon: <DisplayIcon color={themeMode === 'system' ? accentColor : mutedColor} size={18} />,
      isSelected: themeMode === 'system',
      onSelect: () => onSelectThemeMode('system'),
    },
  ];
}

export function buildMaterialOptions(
  currentMaterial: string,
  onSelectMaterial: (mat: string) => void,
  t: AppTranslations,
): PickerOptionItem[] {
  return MATERIAL_DEFINITIONS.map((def) => ({
    key: def.key,
    title: def.title,
    subtitle: def.getSubtitle(t),
    isSelected: currentMaterial === def.key,
    onSelect: () => onSelectMaterial(def.key),
  }));
}

export function buildInfillOptions(
  currentInfill: number,
  onSelectInfill: (infill: number) => void,
  t: AppTranslations,
): PickerOptionItem[] {
  return INFILL_DEFINITIONS.map((def) => ({
    key: String(def.value),
    title: def.getTitle(def.value),
    subtitle: def.getSubtitle(t),
    isSelected: currentInfill === def.value,
    onSelect: () => onSelectInfill(def.value),
  }));
}

export function buildPrinterOptions(
  currentPrinter: string,
  onSelectPrinter: (printer: string) => void,
  t: AppTranslations,
): PickerOptionItem[] {
  return PRINTER_DEFINITIONS.map((def) => ({
    key: def.key,
    title: def.title,
    subtitle: def.getSubtitle(t),
    isSelected: currentPrinter === def.key,
    onSelect: () => onSelectPrinter(def.key),
  }));
}

export function getPickerHeader(
  activePicker: ActivePicker,
  t: AppTranslations,
): { title: string; subtitle: string } {
  switch (activePicker) {
    case 'language':
      return {
        title: t.settings.selectLanguage,
        subtitle: t.settings.selectLanguageDesc,
      };
    case 'appearance':
      return {
        title: t.settings.selectAppearance,
        subtitle: t.settings.selectAppearanceDesc,
      };
    case 'material':
      return {
        title: t.settings.defaultMaterial,
        subtitle: t.settings.defaultMaterialDesc,
      };
    case 'infill':
      return {
        title: t.settings.defaultInfill,
        subtitle: t.settings.defaultInfillDesc,
      };
    case 'printer':
      return {
        title: t.settings.defaultPrinter,
        subtitle: t.settings.defaultPrinterDesc,
      };
    default:
      return { title: '', subtitle: '' };
  }
}
