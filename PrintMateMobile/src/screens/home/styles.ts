import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  heroBanner: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  heroTextCol: {
    gap: 6,
  },
  heroBadge: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 14,
    borderTopWidth: 1,
  },
  heroStatItem: {
    alignItems: 'center',
    gap: 2,
  },
  heroStatNumber: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  heroStatLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  heroStatDivider: {
    width: 1,
    height: 24,
  },
  sectionContainer: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionGridContainer: {
    gap: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionSubtitle: {
    fontSize: 11,
  },
  liveJobCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  liveJobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveJobTitleCol: {
    gap: 2,
  },
  liveJobPrinterName: {
    fontSize: 15,
    fontWeight: '600',
  },
  liveJobModelName: {
    fontSize: 13,
    fontWeight: '500',
  },
  liveJobProgressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  liveJobProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  liveJobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveJobThermals: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveJobThermalText: {
    fontSize: 11,
    fontWeight: '600',
    marginRight: 6,
    fontVariant: ['tabular-nums'],
  },
  monitorCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  monitorCTAText: {
    fontSize: 12,
    fontWeight: '600',
  },
  featuredList: {
    gap: 14,
  },
  featuredCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  featuredImgContainer: {
    height: 170,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 8,
  },
  featuredImg: {
    width: '92%',
    height: '92%',
  },
  activePreviewBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    zIndex: 2,
  },
  activePreviewBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  featuredInfo: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  featuredTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  featuredDescription: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    marginTop: 2,
  },
  featuredSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 3,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 9,
    marginBottom: 9,
  },
  metricPill: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 5,
  },
  metricCurrencySymbol: {
    fontSize: 12,
    fontWeight: '700',
    marginRight: 1,
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  featuredActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inspectBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inspectBtnText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  printBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  printBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  bottomSpacer: {
    height: 60,
  },
});

