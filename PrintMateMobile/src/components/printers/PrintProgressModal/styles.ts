import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  moreBtn: {
    padding: 8,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 28,
  },
  ringContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenterText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  progressNumber: {
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  progressStatus: {
    fontSize: 13,
    fontWeight: '500',
  },
  timeMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 24,
  },
  timeMetricColumn: {
    alignItems: 'center',
    gap: 4,
  },
  timeDivider: {
    width: 1,
    height: 32,
  },
  timeLabel: {
    fontSize: 12,
  },
  timeValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  thermalsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  thermalBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  thermalTextCol: {
    gap: 2,
  },
  thermalLabel: {
    fontSize: 11,
  },
  thermalVal: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  bottomActionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
  },
  actionBtn: {
    flex: 1,
  },
});

