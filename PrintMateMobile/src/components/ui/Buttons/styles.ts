import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  baseButton: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  dangerText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});

