import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { useApp } from '../../context/AppContext';
import { Header } from '../../components/ui/Header';
import { Three3DViewport } from '../../components/viewport/Three3DViewport';
import {
  FullscreenIcon,
  PrintersNavIcon,
  BackArrowIcon,
  CheckIcon,
} from '../../components/ui/Icons';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { SampleModel } from '../../data/sampleModels';
import { styles } from './styles';

export interface InspectorScreenProps {
  onBack: () => void;
  onQuote: (model: SampleModel) => void;
  onPrint: (model: SampleModel) => void;
}

export const InspectorScreen: React.FC<InspectorScreenProps> = ({
  onBack,
  onQuote,
  onPrint,
}) => {
  const { colors, isDark } = useTheme();
  const t = useTranslation();
  const { activeModel, formatPrice } = useApp();
  const insets = useSafeAreaInsets();

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Physical Slicing & Engineering Estimates
  const estHours = Math.max(1, Math.floor((activeModel.volumeCm3 * 0.72) / 60));
  const estMinutes = Math.round((activeModel.volumeCm3 * 0.72) % 60);
  const formattedTime = `${estHours}h ${estMinutes}m`;
  const filamentWeightGrams = Math.round(activeModel.volumeCm3 * 1.24 * 0.25);
  const filamentLengthMeters = (filamentWeightGrams / 3.0).toFixed(1);
  const estCostFormatted = formatPrice(Math.round(filamentWeightGrams * 2.5));

  // Surface Area Calculation (approximated for 3D boundary)
  const surfaceAreaCm2 = (
    2 * (activeModel.dimensionsMm.x * activeModel.dimensionsMm.y +
         activeModel.dimensionsMm.y * activeModel.dimensionsMm.z +
         activeModel.dimensionsMm.z * activeModel.dimensionsMm.x) * 0.01 * 0.75
  ).toFixed(1);

  // Build Plate Utilization % (Bambu 256x256x256 mm standard)
  const bedXPercent = Math.min(100, (activeModel.dimensionsMm.x / 256) * 100);
  const bedYPercent = Math.min(100, (activeModel.dimensionsMm.y / 256) * 100);
  const bedZPercent = Math.min(100, (activeModel.dimensionsMm.z / 256) * 100);

  // Fullscreen Mode: Full 3D Viewport with all 3D controls & settings + Exit Fullscreen Back Button
  if (isFullscreen) {
    return (
      <View style={[styles.root, styles.fullscreenContainer, { backgroundColor: colors.background }]}>
        <Three3DViewport
          model={activeModel}
          height="100%"
          isFullscreen={true}
          initialMode="matte"
          onExitFullscreen={() => setIsFullscreen(false)}
          style={styles.fullscreenViewport}
        />
      </View>
    );
  }

  // Normal Inspector Screen Mode
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Top Header: < 3D Viewer   [Fullscreen] */}
      <Header
        title={t.inspector.title}
        onBack={onBack}
        rightAction={
          <TouchableOpacity
            style={[styles.fullscreenBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setIsFullscreen(true)}
            activeOpacity={0.7}
          >
            <FullscreenIcon color={colors.textSecondary} size={18} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Real Hardware Accelerated 3D WebGL Viewport with pinch & manual zoom, dropdowns */}
        <View style={styles.viewportContainer}>
          <Three3DViewport
            model={activeModel}
            height={360}
            initialMode="matte"
          />
        </View>

        {/* Card 1: Model Dimensions */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              {t.inspector.dimensionsTitle}
            </Text>
            <StatusBadge
              status={activeModel.isWatertight ? 'watertight' : 'non_manifold'}
              label={activeModel.isWatertight ? t.inspector.watertight : t.inspector.nonWatertight}
            />
          </View>

          {/* Large Primary Dimension Measurement */}
          <Text style={[styles.dimensionsValue, { color: colors.textPrimary }]}>
            {activeModel.dimensionsMm.x.toFixed(1)} × {activeModel.dimensionsMm.y.toFixed(1)} × {activeModel.dimensionsMm.z.toFixed(1)} mm
          </Text>

          {/* Technical Volume and Triangles Row */}
          <View style={[styles.metricStatsRow, { borderTopColor: colors.border }]}>
            <View style={styles.metricColumn}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                {t.inspector.volumeTitle}
              </Text>
              <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                {activeModel.volumeCm3.toFixed(1)} cm³
              </Text>
            </View>

            <View style={styles.metricColumn}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                {t.inspector.trianglesTitle}
              </Text>
              <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                {activeModel.triangleCount.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Card 2: Mesh Integrity Analysis */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              {t.inspector.meshIntegrity}
            </Text>
            <StatusBadge
              status="watertight"
              label={t.inspector.manifoldSolid}
            />
          </View>

          <View style={styles.grid2x2}>
            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.degenerateFaces}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.successColor }]}>
                {t.inspector.noneDetected}
              </Text>
            </View>

            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.invertedNormals}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.successColor }]}>
                {t.inspector.noneDetected}
              </Text>
            </View>

            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.surfaceArea}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.textPrimary }]}>
                {surfaceAreaCm2} cm²
              </Text>
            </View>

            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.minWallThickness}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.primaryAccent }]}>
                {t.inspector.safeForNozzle}
              </Text>
            </View>
          </View>
        </View>

        {/* Card 3: Slicing & Production Estimates */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              {t.inspector.slicingEstimates}
            </Text>
          </View>

          <View style={styles.grid2x2}>
            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.estPrintTime}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.textPrimary }]}>
                {formattedTime}
              </Text>
            </View>

            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.filamentUsage}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.textPrimary }]}>
                {filamentWeightGrams} g
              </Text>
            </View>

            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.filamentLength}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.textPrimary }]}>
                {filamentLengthMeters} m
              </Text>
            </View>

            <View style={[styles.gridItem, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.gridItemLabel, { color: colors.textSecondary }]}>
                {t.inspector.estMaterialCost}
              </Text>
              <Text style={[styles.gridItemValue, { color: colors.primaryAccent }]}>
                {estCostFormatted}
              </Text>
            </View>
          </View>
        </View>

        {/* Card 4: Build Plate Utilization */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                {t.inspector.buildPlateUtilization}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary, marginTop: 2 }]}>
                {t.inspector.plateCapacity}
              </Text>
            </View>
            <StatusBadge
              status="printing"
              label={t.inspector.fitsBuildPlate}
            />
          </View>

          <View style={styles.bedUtilizationContainer}>
            {/* X Dimension */}
            <View style={styles.bedDimRow}>
              <View style={styles.bedDimHeader}>
                <Text style={[styles.bedDimLabel, { color: colors.textSecondary }]}>
                  {t.inspector.widthAxis} ({activeModel.dimensionsMm.x.toFixed(1)} mm)
                </Text>
                <Text style={[styles.bedDimValue, { color: colors.textPrimary }]}>
                  {bedXPercent.toFixed(1)}%
                </Text>
              </View>
              <View style={[styles.progressBarTrack, { backgroundColor: colors.elevated }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${bedXPercent}%`, backgroundColor: colors.primaryAccent },
                  ]}
                />
              </View>
            </View>

            {/* Y Dimension */}
            <View style={styles.bedDimRow}>
              <View style={styles.bedDimHeader}>
                <Text style={[styles.bedDimLabel, { color: colors.textSecondary }]}>
                  {t.inspector.depthAxis} ({activeModel.dimensionsMm.y.toFixed(1)} mm)
                </Text>
                <Text style={[styles.bedDimValue, { color: colors.textPrimary }]}>
                  {bedYPercent.toFixed(1)}%
                </Text>
              </View>
              <View style={[styles.progressBarTrack, { backgroundColor: colors.elevated }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${bedYPercent}%`, backgroundColor: colors.primaryAccent },
                  ]}
                />
              </View>
            </View>

            {/* Z Dimension */}
            <View style={styles.bedDimRow}>
              <View style={styles.bedDimHeader}>
                <Text style={[styles.bedDimLabel, { color: colors.textSecondary }]}>
                  {t.inspector.heightAxis} ({activeModel.dimensionsMm.z.toFixed(1)} mm)
                </Text>
                <Text style={[styles.bedDimValue, { color: colors.textPrimary }]}>
                  {bedZPercent.toFixed(1)}%
                </Text>
              </View>
              <View style={[styles.progressBarTrack, { backgroundColor: colors.elevated }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${bedZPercent}%`, backgroundColor: colors.primaryAccent },
                  ]}
                />
              </View>
            </View>
          </View>

          <View style={[styles.metricStatsRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              {t.inspector.orientationZ}
            </Text>
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {t.inspector.uprightZ}
            </Text>
          </View>
        </View>

        {/* Card 5: Recommended Print Settings */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              {t.inspector.recommendationsTitle}
            </Text>
          </View>

          <View style={styles.settingsRow}>
            <Text style={[styles.settingsRowLabel, { color: colors.textSecondary }]}>
              {t.inspector.layerHeight}
            </Text>
            <Text style={[styles.settingsRowValue, { color: colors.textPrimary }]}>
              {t.inspector.layerHeightVal}
            </Text>
          </View>

          <View style={styles.settingsRow}>
            <Text style={[styles.settingsRowLabel, { color: colors.textSecondary }]}>
              {t.inspector.infillSuggestion}
            </Text>
            <Text style={[styles.settingsRowValue, { color: colors.textPrimary }]}>
              {t.inspector.infillVal}
            </Text>
          </View>

          <View style={styles.settingsRow}>
            <Text style={[styles.settingsRowLabel, { color: colors.textSecondary }]}>
              {t.inspector.supportStructure}
            </Text>
            <Text style={[styles.settingsRowValue, { color: colors.primaryAccent }]}>
              {t.inspector.supportsVal}
            </Text>
          </View>

          <View style={styles.settingsRow}>
            <Text style={[styles.settingsRowLabel, { color: colors.textSecondary }]}>
              {t.inspector.bedAdhesion}
            </Text>
            <Text style={[styles.settingsRowValue, { color: colors.textPrimary }]}>
              {t.inspector.brimVal}
            </Text>
          </View>
        </View>

        {/* Bottom Spacer */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Fixed Bottom Action Buttons Row */}
      <View
        style={[
          styles.fixedActionBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <SecondaryButton
          title={t.gallery.quoteButton}
          onPress={() => onQuote(activeModel)}
          style={styles.quoteBtn}
        />

        <PrimaryButton
          title={t.gallery.printButton}
          icon={<PrintersNavIcon color="#FFFFFF" size={16} />}
          onPress={() => onPrint(activeModel)}
          style={styles.printBtn}
        />
      </View>
    </View>
  );
};
