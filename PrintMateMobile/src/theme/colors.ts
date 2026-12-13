/**
 * PrintMate Mobile - Color Palette & Semantic Tokens
 * Precision Industrial 3D Printing Companion Design System.
 * Exact tokens per specification:
 * Dark:  bg #111318, surface #191D25, elevated #222936, border #303744,
 *        primary #F28C28, primaryPressed #D97716, textPrimary #F4F5F7,
 *        textSecondary #A1AAB8, textMuted #727D8D, success #16A477,
 *        warning #E5A23B, error #DC5656
 * Light: bg #F5F6F8, surface #FFFFFF, elevated #EDF0F4, border #DFE3E9,
 *        primary #E87D19, textPrimary #202631, textSecondary #667181,
 *        textMuted #929BA8, success #128663, warning #B7791F, error #CB4545
 */

export interface ColorShades {
  100: string;
  200: string;
  300: string;
  400: string;
  500: string; // Base
  600: string;
  700: string;
  800: string;
  900: string;
  [key: number]: string;
}

// Brand Primary Shades (Precision CAD Safety Orange)
export const PRIMARY_DARK_SHADES: ColorShades = {
  100: '#FEF3E7',
  200: '#FCD8B6',
  300: '#F9BC84',
  400: '#F5A152',
  500: '#F28C28', // Spec primary accent
  600: '#D97716', // Spec primary pressed
  700: '#B85E0E',
  800: '#8C4407',
  900: '#472202',
};

export const PRIMARY_LIGHT_SHADES: ColorShades = {
  100: '#FEF0E2',
  200: '#FCD3AA',
  300: '#F9B472',
  400: '#F5963B',
  500: '#E87D19', // Spec light primary accent
  600: '#CE6A0F',
  700: '#AA540A',
  800: '#7F3C05',
  900: '#3D1B01',
};

// Neutral Dark Shades
export const NEUTRAL_DARK_SHADES: ColorShades = {
  100: '#F4F5F7', // Spec main text
  200: '#A1AAB8', // Spec secondary text
  300: '#727D8D', // Spec muted text
  400: '#485262',
  500: '#303744', // Spec border
  600: '#2A313E',
  700: '#222936', // Spec elevated surface
  800: '#191D25', // Spec surface
  900: '#111318', // Spec background
};

// Neutral Light Shades
export const NEUTRAL_LIGHT_SHADES: ColorShades = {
  100: '#202631', // Spec main text
  200: '#667181', // Spec secondary text
  300: '#929BA8', // Spec muted text
  400: '#C2C9D4',
  500: '#DFE3E9', // Spec border
  600: '#E7EAF0',
  700: '#EDF0F4', // Spec elevated surface
  800: '#FFFFFF', // Spec surface
  900: '#F5F6F8', // Spec background
};

// Success Shades
export const SUCCESS_DARK_SHADES: ColorShades = {
  100: '#D3F4E9',
  200: '#9CE5CC',
  300: '#64D3AE',
  400: '#38BE92',
  500: '#16A477', // Spec dark success
  600: '#11845E',
  700: '#0C6446',
  800: '#07452F',
  900: '#032619',
};

export const SUCCESS_LIGHT_SHADES: ColorShades = {
  100: '#DDF4EC',
  200: '#AEE4D3',
  300: '#7AD1B7',
  400: '#49BC9B',
  500: '#128663', // Spec light success
  600: '#0E6C4F',
  700: '#09513B',
  800: '#063728',
  900: '#031E15',
};

// Warning Shades
export const WARNING_DARK_SHADES: ColorShades = {
  100: '#FCF3E5',
  200: '#F8DEB8',
  300: '#F3C78B',
  400: '#EDB35E',
  500: '#E5A23B', // Spec dark warning
  600: '#C68524',
  700: '#9D6515',
  800: '#6F450B',
  900: '#3B2303',
};

export const WARNING_LIGHT_SHADES: ColorShades = {
  100: '#FAF0DE',
  200: '#F3D9A8',
  300: '#EAC173',
  400: '#DDA343',
  500: '#B7791F', // Spec light warning
  600: '#9B6415',
  700: '#784C0E',
  800: '#523207',
  900: '#2A1902',
};

// Error Shades
export const ERROR_DARK_SHADES: ColorShades = {
  100: '#FBE6E6',
  200: '#F5BCBC',
  300: '#EC8E8E',
  400: '#E56868',
  500: '#DC5656', // Spec dark error
  600: '#C03838',
  700: '#9B2424',
  800: '#701616',
  900: '#3D0A0A',
};

export const ERROR_LIGHT_SHADES: ColorShades = {
  100: '#FAE5E5',
  200: '#F3BCBC',
  300: '#E88E8E',
  400: '#DC6464',
  500: '#CB4545', // Spec light error
  600: '#B22F2F',
  700: '#8E1F1F',
  800: '#671313',
  900: '#380909',
};

// Subtle secondary accent (for telemetry, graph breakdown)
export const SECONDARY_SHADES: ColorShades = {
  100: '#EBF1FF',
  200: '#C5D8FF',
  300: '#9ABEFF',
  400: '#6D9FFF',
  500: '#4A7EFF',
  600: '#3064E0',
  700: '#1E49B4',
  800: '#113180',
  900: '#071A4D',
};

export interface ThemePalette {
  isDark: boolean;
  // Core Spec Tokens
  background: string;
  surface: string;
  elevated: string;
  border: string;
  borderSubtle: string;
  primaryAccent: string;
  primaryPressed: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  successColor: string;
  warningColor: string;
  errorColor: string;
  // Semantic Aliases for compatibility
  surfaceInset: string;
  surfaceFloating: string;
  textTertiary: string;
  // Color shades
  primary: ColorShades;
  accent: ColorShades;
  neutral: ColorShades;
  success: ColorShades;
  warning: ColorShades;
  error: ColorShades;
}

export const DARK_THEME: ThemePalette = {
  isDark: true,
  background: '#111318',
  surface: '#191D25',
  elevated: '#222936',
  border: '#303744',
  borderSubtle: '#222936',
  primaryAccent: '#F28C28',
  primaryPressed: '#D97716',
  textPrimary: '#F4F5F7',
  textSecondary: '#A1AAB8',
  textMuted: '#727D8D',
  successColor: '#16A477',
  warningColor: '#E5A23B',
  errorColor: '#DC5656',
  surfaceInset: '#222936',
  surfaceFloating: '#191D25',
  textTertiary: '#727D8D',
  primary: PRIMARY_DARK_SHADES,
  accent: PRIMARY_DARK_SHADES,
  neutral: NEUTRAL_DARK_SHADES,
  success: SUCCESS_DARK_SHADES,
  warning: WARNING_DARK_SHADES,
  error: ERROR_DARK_SHADES,
};

export const LIGHT_THEME: ThemePalette = {
  isDark: false,
  background: '#F5F6F8',
  surface: '#FFFFFF',
  elevated: '#EDF0F4',
  border: '#DFE3E9',
  borderSubtle: '#EDF0F4',
  primaryAccent: '#E87D19',
  primaryPressed: '#CE6A0F',
  textPrimary: '#202631',
  textSecondary: '#667181',
  textMuted: '#929BA8',
  successColor: '#128663',
  warningColor: '#B7791F',
  errorColor: '#CB4545',
  surfaceInset: '#EDF0F4',
  surfaceFloating: '#FFFFFF',
  textTertiary: '#929BA8',
  primary: PRIMARY_LIGHT_SHADES,
  accent: PRIMARY_LIGHT_SHADES,
  neutral: NEUTRAL_LIGHT_SHADES,
  success: SUCCESS_LIGHT_SHADES,
  warning: WARNING_LIGHT_SHADES,
  error: ERROR_LIGHT_SHADES,
};
