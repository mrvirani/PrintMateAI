import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Share,
  Alert,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { useApp, CurrencyCode, SavedEstimate, CURRENCIES } from '../../context/AppContext';
import { Header } from '../../components/ui/Header';
import { SampleModel } from '../../data/sampleModels';
import { PrintInvoiceModal } from '../../components/calculator';
import {
  ChevronDownIcon,
  MinusIcon,
  PlusIcon,
  DocumentPdfIcon,
  CheckIcon,
  ShareIcon,
} from '../../components/ui/Icons';
import { PrimaryButton } from '../../components/ui/Buttons';
import { styles } from './styles';

export interface EstimatorScreenProps {
  activeModel: SampleModel;
  onBack?: () => void;
}

interface MaterialOption {
  id: string;
  name: string;
  pricePerKgInr: number;
  densityGCm3: number;
}

const MATERIALS: MaterialOption[] = [
  { id: 'pla', name: 'PLA', pricePerKgInr: 850, densityGCm3: 1.24 },
  { id: 'petg', name: 'PETG', pricePerKgInr: 950, densityGCm3: 1.27 },
  { id: 'abs', name: 'ABS', pricePerKgInr: 850, densityGCm3: 1.05 },
  { id: 'tpu', name: 'TPU', pricePerKgInr: 1750, densityGCm3: 1.21 },
  { id: 'asa', name: 'ASA', pricePerKgInr: 1400, densityGCm3: 1.07 },
  { id: 'pacf', name: 'PA-CF', pricePerKgInr: 2800, densityGCm3: 1.18 },
];

export const EstimatorScreen: React.FC<EstimatorScreenProps> = ({
  activeModel,
  onBack,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const { currency, setCurrency, currencyConfig, formatPrice, savedEstimates } = useApp();

  const handleShareEstimate = async (est: SavedEstimate) => {
    const text = `*3D PRINT COMMERCIAL ESTIMATE*
Ref: ${est.invoiceNumber}
Client: ${est.clientName}
Model: ${est.modelName}
Mass: ${est.filamentMassGrams}g (${est.materialName})
Print Time: ${est.printDurationText}
Date: ${est.date}
*TOTAL: ₹${est.totalAmountInr.toFixed(2)}*

PrintMate 3D Pre-Slicing Workbench`;

    try {
      await Share.share({ message: text, title: `Estimate ${est.invoiceNumber}` });
    } catch {
      Alert.alert(t.common.appName, t.estimator.copiedClipboard);
    }
  };

  const [selectedMaterial, setSelectedMaterial] = useState<MaterialOption>(MATERIALS[0]);
  const [infillPercent, setInfillPercent] = useState<number>(20);
  const [machineWatts] = useState<number>(120);
  const [electricityTariffInr] = useState<number>(8.0);
  const [wastePercent] = useState<number>(10);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState<boolean>(false);
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState<boolean>(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState<boolean>(false);

  // Deterministic physical calculations
  const infillFactor = 0.2 + 0.8 * (infillPercent / 100);
  const calculatedMassGrams = Math.max(
    5,
    Math.round(activeModel.volumeCm3 * selectedMaterial.densityGCm3 * infillFactor)
  );

  const calculatedHours = Math.max(0.3, Math.round((calculatedMassGrams / 50) * 10) / 10);
  const totalMinutes = Math.round(calculatedHours * 60);
  const formattedHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  const formattedDuration =
    formattedHours > 0
      ? `${formattedHours}h ${remainingMinutes}m`
      : `${remainingMinutes}m`;

  const materialCost = (calculatedMassGrams / 1000) * selectedMaterial.pricePerKgInr;
  const electricityCost = (machineWatts / 1000) * calculatedHours * electricityTariffInr;
  const wasteCost = materialCost * (wastePercent / 100);
  const totalCost = materialCost + electricityCost + wasteCost;

  const matPct = totalCost > 0 ? Math.round((materialCost / totalCost) * 100) : 0;
  const pwrPct = totalCost > 0 ? Math.round((electricityCost / totalCost) * 100) : 0;
  const wstPct = Math.max(0, 100 - matPct - pwrPct);

  const handleInfillChange = (delta: number) => {
    setInfillPercent((prev) => Math.max(5, Math.min(100, prev + delta)));
  };

  const currencies: CurrencyCode[] = ['INR', 'USD', 'EUR'];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Screen 3 Top Header: < Cost Estimator   [INR] */}
      <Header
        title={t.estimator.title}
        onBack={onBack}
        rightAction={
          <TouchableOpacity
            style={[
              styles.currencySelector,
              {
                backgroundColor: colors.surface,
                borderColor: isCurrencyDropdownOpen ? colors.primaryAccent : colors.border,
              },
            ]}
            onPress={() => setIsCurrencyDropdownOpen(!isCurrencyDropdownOpen)}
            activeOpacity={0.8}
          >
            <Text style={[styles.currencyText, { color: colors.textPrimary }]}>
              {currency}
            </Text>
            <ChevronDownIcon color={colors.textSecondary} size={14} />
          </TouchableOpacity>
        }
      />

      {/* Backdrop for closing currency dropdown */}
      {isCurrencyDropdownOpen && (
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => setIsCurrencyDropdownOpen(false)}
        />
      )}

      {/* Floating Currency Popover Dropdown (Web-style anchored right below the header button) */}
      {isCurrencyDropdownOpen && (
        <View
          style={[
            styles.currencyPopoverMenu,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.currencyPopoverHeading, { color: colors.textSecondary }]}>
            {t.settings.currency}
          </Text>
          {currencies.map((code) => {
            const isSelected = currency === code;
            const cfg = CURRENCIES[code];
            return (
              <TouchableOpacity
                key={code}
                style={[
                  styles.currencyPopoverItem,
                  isSelected && { backgroundColor: colors.elevated },
                ]}
                onPress={() => {
                  setCurrency(code);
                  setIsCurrencyDropdownOpen(false);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.currencyPopoverItemLeft}>
                  <View style={[styles.currencySymbolBadge, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
                    <Text style={[styles.currencySymbolText, { color: colors.primaryAccent }]}>
                      {cfg.symbol}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.currencyPopoverItemText,
                      { color: isSelected ? colors.primaryAccent : colors.textPrimary },
                    ]}
                  >
                    {code}
                  </Text>
                </View>
                {isSelected && <CheckIcon color={colors.primaryAccent} size={14} />}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Estimated Print Cost Hero Card (Screen 3) */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>
            {t.estimator.estimatedPrintCost}
          </Text>

          <Text style={[styles.heroPrice, { color: colors.primaryAccent }]}>
            {formatPrice(totalCost)}
          </Text>

          {/* Segmented Proportional Distribution Bar */}
          <View style={styles.segmentedBar}>
            <View
              style={[
                styles.segmentItem,
                { width: `${matPct}%`, backgroundColor: colors.primaryAccent },
              ]}
            />
            <View
              style={[
                styles.segmentItem,
                { width: `${pwrPct}%`, backgroundColor: '#4A7EFF' },
              ]}
            />
            <View
              style={[
                styles.segmentItem,
                { width: `${wstPct}%`, backgroundColor: colors.border },
              ]}
            />
          </View>

          {/* Legend Row */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.primaryAccent }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                {t.estimator.materialPercent}
              </Text>
              <Text style={[styles.legendValue, { color: colors.textPrimary }]}>
                {formatPrice(materialCost)}
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4A7EFF' }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                {t.estimator.powerPercent}
              </Text>
              <Text style={[styles.legendValue, { color: colors.textPrimary }]}>
                {formatPrice(electricityCost)}
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.textMuted }]} />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                {t.estimator.bufferPercent}
              </Text>
              <Text style={[styles.legendValue, { color: colors.textPrimary }]}>
                {formatPrice(wasteCost)}
              </Text>
            </View>
          </View>
        </View>

        {/* Material Selection 2x3 Grid (Screen 3) */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t.estimator.materialSelection}
          </Text>

          <View style={styles.materialGridContainer}>
            {[0, 3].map((startIndex) => (
              <View key={startIndex} style={styles.materialRow}>
                {MATERIALS.slice(startIndex, startIndex + 3).map((mat) => {
                  const isSelected = selectedMaterial.id === mat.id;
                  return (
                    <TouchableOpacity
                      key={mat.id}
                      onPress={() => setSelectedMaterial(mat)}
                      activeOpacity={0.75}
                      style={[
                        styles.materialCard,
                        {
                          backgroundColor: isSelected
                            ? colors.isDark
                              ? '#3D250F'
                              : '#FEF0E2'
                            : colors.elevated,
                          borderColor: isSelected ? colors.primaryAccent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.materialName,
                          { color: isSelected ? colors.primaryAccent : colors.textPrimary },
                        ]}
                      >
                        {mat.name}
                      </Text>
                      <Text style={[styles.materialPrice, { color: colors.textSecondary }]}>
                        {currencyConfig.symbol}{Math.round(mat.pricePerKgInr * currencyConfig.rateToInr)}/kg
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Infill Density Stepper & Slider (Screen 3) */}
        <View
          style={[
            styles.cardContainer,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.cardLabel, { color: colors.textPrimary }]}>
              {t.estimator.infillDensity}
            </Text>

            <View style={styles.stepperContainer}>
              <TouchableOpacity
                onPress={() => handleInfillChange(-5)}
                style={[styles.stepperBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
                activeOpacity={0.7}
              >
                <MinusIcon color={colors.textPrimary} size={14} />
              </TouchableOpacity>

              <Text style={[styles.stepperValue, { color: colors.primaryAccent }]}>
                {infillPercent}%
              </Text>

              <TouchableOpacity
                onPress={() => handleInfillChange(5)}
                style={[styles.stepperBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
                activeOpacity={0.7}
              >
                <PlusIcon color={colors.textPrimary} size={14} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Slider Progress Bar */}
          <View style={[styles.sliderTrack, { backgroundColor: colors.elevated }]}>
            <View
              style={[
                styles.sliderFill,
                { width: `${infillPercent}%`, backgroundColor: colors.primaryAccent },
              ]}
            />
          </View>
        </View>

        {/* Filament Mass Row (Screen 3) */}
        <View
          style={[
            styles.rowCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardLabel, { color: colors.textPrimary }]}>
            {t.estimator.filamentMass}
          </Text>
          <Text style={[styles.cardValue, { color: colors.textPrimary }]}>
            {calculatedMassGrams} g
          </Text>
        </View>

        {/* Expandable Breakdown Accordion */}
        <TouchableOpacity
          style={[
            styles.accordionTrigger,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={() => setIsBreakdownOpen(!isBreakdownOpen)}
          activeOpacity={0.75}
        >
          <Text style={[styles.accordionText, { color: colors.textSecondary }]}>
            {t.estimator.viewBreakdown}
          </Text>
          <ChevronDownIcon
            color={colors.textSecondary}
            size={16}
          />
        </TouchableOpacity>

        {isBreakdownOpen && (
          <View
            style={[
              styles.breakdownTable,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.tableRow}>
              <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>
                Print Time
              </Text>
              <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                {formattedDuration}
              </Text>
            </View>

            <View style={styles.tableRow}>
              <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>
                Power Consumption
              </Text>
              <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                {machineWatts} W @ ₹{electricityTariffInr}/kWh
              </Text>
            </View>

            <View style={styles.tableRow}>
              <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>
                Purge & Safety Margin
              </Text>
              <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                {wastePercent}%
              </Text>
            </View>

            <View style={[styles.tableRow, { borderBottomWidth: 0 }]}>
              <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>
                Model Net Volume
              </Text>
              <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                {activeModel.volumeCm3.toFixed(1)} cm³
              </Text>
            </View>
          </View>
        )}

        {/* Generate PDF Primary CTA Button (Screen 3) */}
        <PrimaryButton
          title={t.estimator.generatePdf}
          icon={<DocumentPdfIcon color="#FFFFFF" size={18} />}
          onPress={() => setIsInvoiceModalOpen(true)}
          style={styles.generatePdfBtn}
        />

        {/* Saved Quotation History Section */}
        {savedEstimates.length > 0 && (
          <View style={styles.historySection}>
            <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
              {t.settings.savedQuotesTitle}
            </Text>

            <View style={styles.historyList}>
              {savedEstimates.map((est) => (
                <View
                  key={est.id}
                  style={[
                    styles.historyCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.historyHeader}>
                    <Text style={[styles.historyRef, { color: colors.primaryAccent }]}>
                      {est.invoiceNumber}
                    </Text>
                    <Text style={[styles.historyDate, { color: colors.textMuted }]}>
                      {est.date}
                    </Text>
                  </View>

                  <Text style={[styles.historyModel, { color: colors.textPrimary }]}>
                    {est.modelName}
                  </Text>
                  <Text style={[styles.historyClient, { color: colors.textSecondary }]}>
                    {est.clientName} · {est.filamentMassGrams}g ({est.materialName})
                  </Text>

                  <View style={[styles.historyFooter, { borderTopColor: colors.border }]}>
                    <Text style={[styles.historyAmount, { color: colors.textPrimary }]}>
                      {formatPrice(est.totalAmountInr)}
                    </Text>

                    <TouchableOpacity
                      onPress={() => handleShareEstimate(est)}
                      style={[styles.shareBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
                      activeOpacity={0.7}
                    >
                      <ShareIcon color={colors.textSecondary} size={14} />
                      <Text style={[styles.shareText, { color: colors.textSecondary }]}>Share</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>


      {/* Commercial PDF Invoice Modal */}
      <PrintInvoiceModal
        visible={isInvoiceModalOpen}
        model={activeModel}
        materialName={selectedMaterial.name}
        filamentMassGrams={calculatedMassGrams}
        printDurationText={formattedDuration}
        materialCostInr={materialCost}
        electricityCostInr={electricityCost}
        bufferCostInr={wasteCost}
        totalCostInr={totalCost}
        onClose={() => setIsInvoiceModalOpen(false)}
      />
    </View>
  );
};
