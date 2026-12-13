import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { useApp } from '../../context/AppContext';
import { Header } from '../../components/ui/Header';
import {
  CubeIcon,
  QuotesNavIcon,
  PrintersNavIcon,
  PlusIcon,
  ChevronRightIcon,
  ThermometerIcon,
  BedHeatIcon,
  ScaleIcon,
  ClockIcon,
} from '../../components/ui/Icons';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SampleModel } from '../../data/sampleModels';
import { MODEL_THUMBNAILS } from '../../data/modelThumbnails';
import { styles } from './styles';

export interface HomeScreenProps {
  onNavigateToTab: (tabId: 'models' | 'quotes' | 'printers' | 'settings') => void;
  onInspectModel: (model: SampleModel) => void;
  onPrintModel: (model: SampleModel) => void;
  onAddPrinterPress: () => void;
  onMonitorJobPress: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToTab,
  onInspectModel,
  onPrintModel,
  onAddPrinterPress,
  onMonitorJobPress,
}) => {
  const { colors, isDark } = useTheme();
  const t = useTranslation();
  const { models, activeModel, setActiveModel, printers, formatPrice, currencyConfig } = useApp();

  const activePrintingPrinter = printers.find((p) => p.status === 'printing' || p.status === 'paused');
  const featuredModels = models.slice(0, 3);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Brand Header */}
      <Header
        showBrand
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* HERO COMPANION BANNER */}
        <View
          style={[
            styles.heroBanner,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.heroTextCol}>
            <Text style={[styles.heroBadge, { color: colors.primaryAccent }]}>
              {t.common.appTagline}
            </Text>
            <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
              Professional 3D Printing Companion
            </Text>
            <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
              Zero-latency workspace to inspect mesh health, calculate deterministic production costs, and dispatch prints.
            </Text>
          </View>

          {/* Quick Metrics Bar */}
          <View style={[styles.heroStatsRow, { borderTopColor: colors.border }]}>
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNumber, { color: colors.textPrimary }]}>
                {models.length}
              </Text>
              <Text style={[styles.heroStatLabel, { color: colors.textSecondary }]}>
                Models Ready
              </Text>
            </View>

            <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />

            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNumber, { color: colors.successColor }]}>
                {printers.filter((p) => p.status !== 'offline').length}
              </Text>
              <Text style={[styles.heroStatLabel, { color: colors.textSecondary }]}>
                Printers Online
              </Text>
            </View>

            <View style={[styles.heroStatDivider, { backgroundColor: colors.border }]} />

            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatNumber, { color: colors.primaryAccent }]}>
                {activePrintingPrinter ? 1 : 0}
              </Text>
              <Text style={[styles.heroStatLabel, { color: colors.textSecondary }]}>
                Active Print
              </Text>
            </View>
          </View>
        </View>

        {/* QUICK ACTIONS HUB */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
              Quick Actions
            </Text>
          </View>

          <View style={styles.actionGridContainer}>
            {/* Row 1: 3D Inspector & Cost Estimator */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => onInspectModel(models[0])}
                activeOpacity={0.75}
              >
                <View style={[styles.actionIconBox, { backgroundColor: colors.elevated }]}>
                  <CubeIcon color={colors.primaryAccent} size={20} />
                </View>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                  3D Inspector
                </Text>
                <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                  Inspect mesh & volume
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => onNavigateToTab('quotes')}
                activeOpacity={0.75}
              >
                <View style={[styles.actionIconBox, { backgroundColor: colors.elevated }]}>
                  <QuotesNavIcon color={colors.primaryAccent} size={20} />
                </View>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                  Cost Estimator
                </Text>
                <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                  Live tariff quotes
                </Text>
              </TouchableOpacity>
            </View>

            {/* Row 2: Printer Fleet & Add Printer */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => onNavigateToTab('printers')}
                activeOpacity={0.75}
              >
                <View style={[styles.actionIconBox, { backgroundColor: colors.elevated }]}>
                  <PrintersNavIcon color={colors.primaryAccent} size={20} />
                </View>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                  Printer Fleet
                </Text>
                <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                  Thermals & status
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={onAddPrinterPress}
                activeOpacity={0.75}
              >
                <View style={[styles.actionIconBox, { backgroundColor: colors.elevated }]}>
                  <PlusIcon color={colors.primaryAccent} size={20} />
                </View>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                  Add Printer
                </Text>
                <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                  Guided 4-step setup
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ACTIVE PRINT JOB WIDGET */}
        {activePrintingPrinter && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
                Live Print Job
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.liveJobCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={onMonitorJobPress}
              activeOpacity={0.8}
            >
              <View style={styles.liveJobHeader}>
                <View style={styles.liveJobTitleCol}>
                  <Text style={[styles.liveJobPrinterName, { color: colors.textPrimary }]}>
                    {activePrintingPrinter.name}
                  </Text>
                  <Text style={[styles.liveJobModelName, { color: colors.primaryAccent }]}>
                    {activePrintingPrinter.activeModelName || 'Active Job'}
                  </Text>
                </View>
                <StatusBadge status="printing" label={activePrintingPrinter.status === 'paused' ? 'Paused' : '58%'} />
              </View>

              {/* Progress bar */}
              <View style={[styles.liveJobProgressTrack, { backgroundColor: colors.elevated }]}>
                <View
                  style={[
                    styles.liveJobProgressFill,
                    { width: `${activePrintingPrinter.progressPercent || 58}%`, backgroundColor: colors.primaryAccent },
                  ]}
                />
              </View>

              <View style={styles.liveJobFooter}>
                <View style={styles.liveJobThermals}>
                  <ThermometerIcon color={colors.primaryAccent} size={14} />
                  <Text style={[styles.liveJobThermalText, { color: colors.textPrimary }]}>
                    {activePrintingPrinter.hotendTemp}°C Nozzle
                  </Text>
                  <BedHeatIcon color={colors.primaryAccent} size={14} />
                  <Text style={[styles.liveJobThermalText, { color: colors.textPrimary }]}>
                    {activePrintingPrinter.bedTemp}°C Bed
                  </Text>
                </View>

                <View style={styles.monitorCTA}>
                  <Text style={[styles.monitorCTAText, { color: colors.primaryAccent }]}>
                    Monitor
                  </Text>
                  <ChevronRightIcon color={colors.primaryAccent} size={14} />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* FEATURED MODELS ROW */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
              Featured 3D Models
            </Text>
            <TouchableOpacity onPress={() => onNavigateToTab('models')}>
              <Text style={[styles.viewAllText, { color: colors.primaryAccent }]}>
                View All Models →
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.featuredList}>
            {featuredModels.map((model) => {
              const thumbnail = MODEL_THUMBNAILS[model.id];
              const isActive = activeModel?.id === model.id;

              return (
                <TouchableOpacity
                  key={model.id}
                  activeOpacity={0.92}
                  onPress={() => setActiveModel(model)}
                  style={[
                    styles.featuredCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isActive ? colors.primaryAccent : colors.border,
                      borderWidth: isActive ? 2 : 1,
                    },
                  ]}
                >
                  <View style={[styles.featuredImgContainer, { backgroundColor: colors.elevated }]}>
                    {thumbnail ? (
                      <Image source={thumbnail} style={styles.featuredImg} resizeMode="contain" />
                    ) : (
                      <Text style={{ color: colors.textSecondary }}>3D</Text>
                    )}

                    {/* Active Badge at preview image right side corner */}
                    {isActive && (
                      <View
                        style={[
                          styles.activePreviewBadge,
                          {
                            borderColor: colors.primaryAccent,
                            backgroundColor: isDark ? 'rgba(242, 140, 40, 0.18)' : 'rgba(232, 125, 25, 0.12)',
                          },
                        ]}
                      >
                        <Text style={[styles.activePreviewBadgeText, { color: colors.primaryAccent }]}>
                          ACTIVE
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.featuredInfo}>
                    <Text style={[styles.featuredTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                      {model.name}
                    </Text>
                    {model.description ? (
                      <Text style={[styles.featuredDescription, { color: colors.textSecondary }]} numberOfLines={2}>
                        {model.description}
                      </Text>
                    ) : null}
                    <Text style={[styles.featuredSubtitle, { color: colors.textMuted }]}>
                      STL • {model.triangleCount.toLocaleString()} {t.inspector.facesUnit}
                    </Text>

                    {/* 3 Metric Pills with Perfect Padding & Center Alignment */}
                    <View style={styles.metricsRow}>
                      <View style={[styles.metricPill, { backgroundColor: colors.elevated }]}>
                        <ScaleIcon color={colors.primaryAccent} size={14} />
                        <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                          {model.massGrams} g
                        </Text>
                      </View>

                      <View style={[styles.metricPill, { backgroundColor: colors.elevated }]}>
                        <ClockIcon color="#7EA2D6" size={14} />
                        <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                          {model.estTime}
                        </Text>
                      </View>

                      <View style={[styles.metricPill, { backgroundColor: colors.elevated }]}>
                        <Text style={[styles.metricCurrencySymbol, { color: colors.primaryAccent }]}>
                          {currencyConfig.symbol}
                        </Text>
                        <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                          {(model.unitPriceEstimateInr * currencyConfig.rateToInr).toFixed(2)}
                        </Text>
                      </View>
                    </View>

                    {/* Actions Row: Inspect with Orange Border & Solid Orange Print */}
                    <View style={styles.featuredActionsRow}>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => {
                          setActiveModel(model);
                          onInspectModel(model);
                        }}
                        style={[
                          styles.inspectBtn,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.primaryAccent,
                          },
                        ]}
                      >
                        <Text style={[styles.inspectBtnText, { color: colors.textPrimary }]}>
                          {t.gallery.inspectButton}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.82}
                        onPress={() => {
                          setActiveModel(model);
                          onPrintModel(model);
                        }}
                        style={[styles.printBtn, { backgroundColor: colors.primaryAccent }]}
                      >
                        <PrintersNavIcon color="#FFFFFF" size={15} />
                        <Text style={styles.printBtnText}>
                          {t.gallery.printButton}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

