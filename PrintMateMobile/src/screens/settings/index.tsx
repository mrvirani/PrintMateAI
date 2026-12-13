import React, { useState, useMemo } from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { useLanguage, useTranslation, SupportedLanguage } from '../../constants';
import { useApp } from '../../context/AppContext';
import { Header } from '../../components/ui/Header';
import {
  GlobeIcon,
  SunIcon,
  MoonIcon,
  CubeIcon,
  LayersIcon,
  PrintersNavIcon,
} from '../../components/ui/Icons';
import { BottomSheetPicker } from '../../components/ui/BottomSheetPicker';
import { SettingSection, SettingRow, SettingsAboutCard } from '../../components/settings';
import {
  ActivePicker,
  buildLanguageOptions,
  buildAppearanceOptions,
  buildMaterialOptions,
  buildInfillOptions,
  buildPrinterOptions,
  getPickerHeader,
} from '../../constants/settingsData';
import { styles } from './styles';

export interface SettingsScreenProps {
  onBack?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const { language, setLanguage } = useLanguage();
  const t = useTranslation();
  const {
    defaultMaterial,
    setDefaultMaterial,
    defaultInfill,
    setDefaultInfill,
    defaultPrinter,
    setDefaultPrinter,
  } = useApp();

  // Bottom Sheet State
  const [activePicker, setActivePicker] = useState<ActivePicker>('none');

  const currentLanguageLabel = useMemo(() => {
    switch (language) {
      case 'hi':
        return t.settings.hindi;
      case 'gu':
        return t.settings.gujarati;
      case 'en':
      default:
        return t.settings.english;
    }
  }, [language, t]);

  const currentAppearanceLabel = useMemo(() => {
    switch (themeMode) {
      case 'system':
        return t.settings.systemMode;
      case 'light':
        return t.settings.lightMode;
      case 'dark':
      default:
        return t.settings.darkMode;
    }
  }, [themeMode, t]);

  // Localized picker options
  const pickerOptions = useMemo(() => {
    switch (activePicker) {
      case 'language':
        return buildLanguageOptions(
          language,
          (lang: SupportedLanguage) => {
            setLanguage(lang);
            setActivePicker('none');
          },
          t,
        );
      case 'appearance':
        return buildAppearanceOptions(
          themeMode,
          (mode) => {
            setThemeMode(mode);
            setActivePicker('none');
          },
          t,
          colors.primaryAccent,
          colors.textSecondary,
        );
      case 'material':
        return buildMaterialOptions(
          defaultMaterial,
          (mat) => {
            setDefaultMaterial(mat);
            setActivePicker('none');
          },
          t,
        );
      case 'infill':
        return buildInfillOptions(
          defaultInfill,
          (infill) => {
            setDefaultInfill(infill);
            setActivePicker('none');
          },
          t,
        );
      case 'printer':
        return buildPrinterOptions(
          defaultPrinter,
          (printer) => {
            setDefaultPrinter(printer);
            setActivePicker('none');
          },
          t,
        );
      default:
        return [];
    }
  }, [
    activePicker,
    language,
    themeMode,
    defaultMaterial,
    defaultInfill,
    defaultPrinter,
    t,
    colors,
    setLanguage,
    setThemeMode,
    setDefaultMaterial,
    setDefaultInfill,
    setDefaultPrinter,
  ]);

  const pickerHeader = useMemo(() => {
    return getPickerHeader(activePicker, t);
  }, [activePicker, t]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Screen Header */}
      <Header
        title={t.settings.title}
        onBack={onBack}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* SECTION 1: Application */}
        <SettingSection title={t.settings.applicationSection}>
          <SettingRow
            icon={<GlobeIcon color={colors.textSecondary} size={18} />}
            label={t.settings.language}
            value={currentLanguageLabel}
            onPress={() => setActivePicker('language')}
            showDivider
          />
          <SettingRow
            icon={
              isDark ? (
                <MoonIcon color={colors.textSecondary} size={18} />
              ) : (
                <SunIcon color={colors.textSecondary} size={18} />
              )
            }
            label={t.settings.appearance}
            value={currentAppearanceLabel}
            onPress={() => setActivePicker('appearance')}
            showDivider={false}
          />
        </SettingSection>

        {/* SECTION 2: Printing Defaults */}
        <SettingSection title={t.settings.printingDefaultsSection}>
          <SettingRow
            icon={<CubeIcon color={colors.textSecondary} size={18} />}
            label={t.settings.defaultMaterial}
            value={defaultMaterial}
            onPress={() => setActivePicker('material')}
            showDivider
          />
          <SettingRow
            icon={<LayersIcon color={colors.textSecondary} size={18} />}
            label={t.settings.defaultInfill}
            value={`${defaultInfill}%`}
            onPress={() => setActivePicker('infill')}
            showDivider
          />
          <SettingRow
            icon={<PrintersNavIcon color={colors.textSecondary} size={18} />}
            label={t.settings.defaultPrinter}
            value={defaultPrinter}
            onPress={() => setActivePicker('printer')}
            showDivider={false}
          />
        </SettingSection>

        {/* SECTION 3: About PrintMate 3D */}
        <SettingSection title={t.settings.aboutSection}>
          <SettingsAboutCard
            appName={t.common.appName}
            appTagline={t.common.appTagline}
            appVersion={t.settings.appVersion}
          />
        </SettingSection>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* REUSABLE SLIDE-UP BOTTOM SHEET PICKER */}
      <BottomSheetPicker
        visible={activePicker !== 'none'}
        title={pickerHeader.title}
        subtitle={pickerHeader.subtitle}
        options={pickerOptions}
        onClose={() => setActivePicker('none')}
      />
    </View>
  );
};

