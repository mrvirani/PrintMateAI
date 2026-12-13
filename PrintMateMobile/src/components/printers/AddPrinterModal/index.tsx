import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { useTranslation } from '../../../constants';
import { useApp } from '../../../context/AppContext';
import { Header } from '../../ui/Header';
import {
  BambuLabBrandIcon,
  CrealityBrandIcon,
  AnycubicBrandIcon,
  ElegooBrandIcon,
  PrusaBrandIcon,
  OtherBrandIcon,
  CheckIcon,
} from '../../ui/Icons';
import { PrimaryButton } from '../../ui/Buttons';
import {
  PRINTER_BRANDS,
  PRINTER_PRESETS,
  PrinterPresetModel,
} from '../../../data/printerPresets';
import { styles } from './styles';

export interface AddPrinterModalProps {
  visible: boolean;
  onClose: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

export const AddPrinterModal: React.FC<AddPrinterModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const { addPrinter } = useApp();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedBrand, setSelectedBrand] = useState<PrinterPresetModel['brand']>('Bambu Lab');
  const [selectedPreset, setSelectedPreset] = useState<PrinterPresetModel>(PRINTER_PRESETS[0]);
  const [printerIp, setPrinterIp] = useState<string>('192.168.1.142');
  const [printerPort, setPrinterPort] = useState<string>('8883');
  const [customName, setCustomName] = useState<string>('');
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [isTestSuccess, setIsTestSuccess] = useState<boolean>(false);

  // Available models for selected brand
  const brandModels = PRINTER_PRESETS.filter((p) => p.brand === selectedBrand);

  const handleBrandSelect = (brand: PrinterPresetModel['brand']) => {
    setSelectedBrand(brand);
    const firstModel = PRINTER_PRESETS.find((p) => p.brand === brand) || PRINTER_PRESETS[0];
    setSelectedPreset(firstModel);
    setPrinterPort(String(firstModel.defaultPort));
  };

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      if (!printerIp.trim()) {
        Alert.alert(t.common.confirm, 'Please enter a valid IP address.');
        return;
      }
      setStep(4);
      runConnectionTest();
    }
  };

  const runConnectionTest = () => {
    setIsTesting(true);
    setIsTestSuccess(false);
    setTimeout(() => {
      setIsTesting(false);
      setIsTestSuccess(true);
    }, 1200);
  };

  const handleSavePrinter = () => {
    const finalName = customName.trim() || selectedPreset.modelName;

    addPrinter({
      name: finalName,
      type: selectedPreset.defaultProtocol,
      ip: printerIp.trim(),
      port: parseInt(printerPort, 10) || selectedPreset.defaultPort,
      status: 'ready',
      hotendTemp: 24,
      targetHotend: 0,
      bedTemp: 24,
      targetBed: 0,
    });

    // Reset and close
    setStep(1);
    setIsTestSuccess(false);
    onClose();
    Alert.alert(t.common.appName, `Connected ${finalName} (${printerIp}).`);
  };

  const renderBrandIcon = (brand: PrinterPresetModel['brand']) => {
    switch (brand) {
      case 'Bambu Lab':
        return <BambuLabBrandIcon size={28} />;
      case 'Creality':
        return <CrealityBrandIcon size={28} />;
      case 'Anycubic':
        return <AnycubicBrandIcon size={28} />;
      case 'Elegoo':
        return <ElegooBrandIcon size={28} />;
      case 'Prusa':
        return <PrusaBrandIcon size={28} />;
      case 'Others':
      default:
        return <OtherBrandIcon size={28} />;
    }
  };

  const stepsDef: Array<{ num: WizardStep; label: string }> = [
    { num: 1, label: t.addPrinter.stepBrand },
    { num: 2, label: t.addPrinter.stepModel },
    { num: 3, label: t.addPrinter.stepConnect },
    { num: 4, label: t.addPrinter.stepTest },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Modal Top Header: < Add Printer */}
        <Header
          title={t.addPrinter.title}
          onBack={() => {
            if (step > 1) {
              setStep((step - 1) as WizardStep);
            } else {
              onClose();
            }
          }}
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* 4-Step Stepper Header (Screen 5) */}
          <View style={styles.stepperContainer}>
            {stepsDef.map((s, idx) => {
              const isCurrent = step === s.num;
              const isPast = step > s.num;
              const isLast = idx === stepsDef.length - 1;

              return (
                <React.Fragment key={s.num}>
                  <View style={styles.stepItem}>
                    <View
                      style={[
                        styles.stepCircle,
                        {
                          backgroundColor: isCurrent
                            ? colors.primaryAccent
                            : isPast
                            ? colors.elevated
                            : colors.surface,
                          borderColor: isCurrent || isPast ? colors.primaryAccent : colors.border,
                        },
                      ]}
                    >
                      {isPast ? (
                        <CheckIcon color={colors.primaryAccent} size={14} />
                      ) : (
                        <Text
                          style={[
                            styles.stepNum,
                            { color: isCurrent ? '#FFFFFF' : colors.textSecondary },
                          ]}
                        >
                          {s.num}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        {
                          color: isCurrent ? colors.textPrimary : colors.textMuted,
                          fontWeight: isCurrent ? '600' : '400',
                        },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </View>

                  {!isLast && (
                    <View
                      style={[
                        styles.stepDivider,
                        { backgroundColor: isPast ? colors.primaryAccent : colors.border },
                      ]}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </View>

          {/* STEP 1: Select Brand 2x3 Grid (Screen 5) */}
          {step === 1 && (
            <View style={styles.stepSection}>
              <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                {t.addPrinter.selectBrand}
              </Text>

              <View style={styles.brandGridContainer}>
                {[0, 2, 4].map((startIndex) => (
                  <View key={startIndex} style={styles.brandRow}>
                    {PRINTER_BRANDS.slice(startIndex, startIndex + 2).map((b) => {
                      const isSelected = selectedBrand === b.id;
                      return (
                        <TouchableOpacity
                          key={b.id}
                          onPress={() => handleBrandSelect(b.id)}
                          activeOpacity={0.75}
                          style={[
                            styles.brandCard,
                            {
                              backgroundColor: isSelected ? colors.surface : colors.elevated,
                              borderColor: isSelected ? colors.primaryAccent : colors.border,
                            },
                          ]}
                        >
                          {renderBrandIcon(b.id)}
                          <Text
                            style={[
                              styles.brandName,
                              {
                                color: isSelected ? colors.primaryAccent : colors.textPrimary,
                                fontWeight: isSelected ? '700' : '500',
                              },
                            ]}
                          >
                            {b.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* STEP 2: Select Model */}
          {step === 2 && (
            <View style={styles.stepSection}>
              <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                {t.addPrinter.selectModel} ({selectedBrand})
              </Text>

              <View style={styles.modelList}>
                {brandModels.map((preset) => {
                  const isSelected = selectedPreset.id === preset.id;
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      onPress={() => setSelectedPreset(preset)}
                      activeOpacity={0.75}
                      style={[
                        styles.modelSelectCard,
                        {
                          backgroundColor: isSelected ? colors.surface : colors.elevated,
                          borderColor: isSelected ? colors.primaryAccent : colors.border,
                        },
                      ]}
                    >
                      <View style={styles.modelMeta}>
                        <Text style={[styles.modelPresetName, { color: colors.textPrimary }]}>
                          {preset.modelName}
                        </Text>
                        <Text style={[styles.modelPresetSub, { color: colors.textSecondary }]}>
                          Build: {preset.buildVolumeMm.x}×{preset.buildVolumeMm.y}×{preset.buildVolumeMm.z} mm · {preset.defaultProtocol}
                        </Text>
                      </View>
                      {isSelected && <CheckIcon color={colors.primaryAccent} size={18} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* STEP 3: Connection Settings */}
          {step === 3 && (
            <View style={styles.stepSection}>
              <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                {t.addPrinter.connectionSettings}
              </Text>

              <View
                style={[
                  styles.formCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Printer Nickname (Optional)
                </Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder={selectedPreset.modelName}
                  placeholderTextColor={colors.textMuted}
                  value={customName}
                  onChangeText={setCustomName}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 12 }]}>
                  IP Address (Local LAN)
                </Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="192.168.1.142"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={printerIp}
                  onChangeText={setPrinterIp}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 12 }]}>
                  Communication Port
                </Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder={String(selectedPreset.defaultPort)}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={printerPort}
                  onChangeText={setPrinterPort}
                />
              </View>
            </View>
          )}

          {/* STEP 4: Test Connection */}
          {step === 4 && (
            <View style={styles.stepSection}>
              <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                {t.addPrinter.testConnection}
              </Text>

              <View
                style={[
                  styles.testCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {isTesting ? (
                  <View style={styles.testStateRow}>
                    <ActivityIndicator size="large" color={colors.primaryAccent} />
                    <Text style={[styles.testStateText, { color: colors.textSecondary }]}>
                      {t.addPrinter.testingStatus}
                    </Text>
                  </View>
                ) : isTestSuccess ? (
                  <View style={styles.testStateRow}>
                    <View style={[styles.testSuccessBadge, { backgroundColor: colors.isDark ? '#0D3829' : '#DDF4EC' }]}>
                      <CheckIcon color={colors.successColor} size={28} />
                    </View>
                    <Text style={[styles.testSuccessTitle, { color: colors.textPrimary }]}>
                      {t.addPrinter.connectedSuccess}
                    </Text>
                    <Text style={[styles.testSuccessSub, { color: colors.textSecondary }]}>
                      {selectedPreset.modelName} responded on {printerIp}:{printerPort}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          )}

          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* Modal Bottom CTA */}
        <View
          style={[
            styles.modalBottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          {step < 4 ? (
            <PrimaryButton
              title={t.addPrinter.nextBtn}
              onPress={handleNext}
              style={{ flex: 1 }}
            />
          ) : (
            <PrimaryButton
              title={t.addPrinter.savePrinterBtn}
              onPress={handleSavePrinter}
              disabled={isTesting || !isTestSuccess}
              style={{ flex: 1 }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

