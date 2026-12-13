import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  aboutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  appIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  aboutMeta: {
    gap: 2,
    flex: 1,
  },
  aboutName: {
    fontSize: 16,
    fontWeight: '700',
  },
  aboutTagline: {
    fontSize: 12,
    fontWeight: '600',
  },
  aboutVersion: {
    fontSize: 11,
  },
});

