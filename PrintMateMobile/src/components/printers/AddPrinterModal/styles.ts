import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  stepItem: {
    alignItems: 'center',
    gap: 6,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '700',
  },
  stepLabel: {
    fontSize: 11,
  },
  stepDivider: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
    marginBottom: 16,
  },
  stepSection: {
    gap: 14,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  brandGridContainer: {
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    gap: 12,
  },
  brandCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 14,
  },
  modelList: {
    gap: 10,
  },
  modelSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  modelMeta: {
    gap: 4,
  },
  modelPresetName: {
    fontSize: 15,
    fontWeight: '600',
  },
  modelPresetSub: {
    fontSize: 12,
  },
  formCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  inputField: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  testCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testStateRow: {
    alignItems: 'center',
    gap: 12,
  },
  testStateText: {
    fontSize: 13,
    fontWeight: '500',
  },
  testSuccessBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  testSuccessTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  testSuccessSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  modalBottomBar: {
    padding: 16,
    borderTopWidth: 1,
  },
  bottomSpacer: {
    height: 40,
  },
});

