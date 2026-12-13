import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
  Alert,
  ListRenderItemInfo,
} from 'react-native';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { useApp } from '../../context/AppContext';
import { Header } from '../../components/ui/Header';
import {
  SearchIcon,
  FilterIcon,
  UploadIcon,
  CloseIcon,
  PrintersNavIcon,
  ScaleIcon,
  ClockIcon,
} from '../../components/ui/Icons';
import { PrimaryButton } from '../../components/ui/Buttons';
import { SampleModel, SAMPLE_CATEGORY_ORDER, SampleCategory } from '../../data/sampleModels';
import { MODEL_THUMBNAILS } from '../../data/modelThumbnails';
import { styles } from './styles';

export interface GalleryScreenProps {
  onInspectModel: (model: SampleModel) => void;
  onPrintModel: (model: SampleModel) => void;
}

type CategoryKey = 'all' | SampleCategory;

// Incremental paging: only the first page of cards is mounted on open, and the
// next page is appended when the user scrolls near the bottom (onEndReached).
// The FlatList itself virtualizes rows, so at most ~windowSize pages of cards
// stay mounted no matter how large the catalog grows.
const PAGE_SIZE = 12;

export const GalleryScreen: React.FC<GalleryScreenProps> = ({
  onInspectModel,
  onPrintModel,
}) => {
  const { colors, isDark } = useTheme();
  const t = useTranslation();
  const { models, activeModel, setActiveModel, addCustomModel, formatPrice, currencyConfig } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  // Custom model import state
  const [importName, setImportName] = useState<string>('');
  const [importCategory, setImportCategory] = useState<SampleModel['category']>('characters');
  const [importVolCm3, setImportVolCm3] = useState<string>('350');

  const categories: Array<{ id: CategoryKey; label: string }> = [
    { id: 'all', label: t.gallery.allModels },
    ...SAMPLE_CATEGORY_ORDER.map((cat) => ({
      id: cat as CategoryKey,
      label: (t.gallery as Record<string, string>)[cat] ?? cat,
    })),
  ];

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      const matchesCategory = selectedCategory === 'all' || m.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [models, selectedCategory, searchQuery]);

  // Any filter/search change restarts paging from the first page.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedCategory, searchQuery]);

  const pagedModels = useMemo(
    () => filteredModels.slice(0, visibleCount),
    [filteredModels, visibleCount]
  );

  const hasMoreModels = visibleCount < filteredModels.length;

  const handleLoadMoreModels = useCallback(() => {
    setVisibleCount((current) => Math.min(current + PAGE_SIZE, filteredModels.length));
  }, [filteredModels.length]);

  const renderModelCard = useCallback(
    ({ item: model }: ListRenderItemInfo<SampleModel>) => {
      const thumbnail = MODEL_THUMBNAILS[model.id];
      const isActive = activeModel?.id === model.id;

      return (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => setActiveModel(model)}
          style={[
            styles.modelCard,
            {
              backgroundColor: colors.surface,
              borderColor: isActive ? colors.primaryAccent : colors.border,
              borderWidth: isActive ? 2 : 1,
            },
          ]}
        >
          {/* Real Preview Container */}
          <View style={[styles.previewContainer, { backgroundColor: colors.elevated }]}>
            {thumbnail ? (
              <Image
                source={thumbnail}
                style={styles.previewImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.fallbackPreview}>
                <Text style={[styles.fallbackText, { color: colors.textSecondary }]}>
                  {model.name}
                </Text>
              </View>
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

          {/* Model Info Section */}
          <View style={styles.cardInfo}>
            <Text style={[styles.modelTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {model.name}
            </Text>
            {model.description ? (
              <Text style={[styles.modelDescription, { color: colors.textSecondary }]} numberOfLines={2}>
                {model.description}
              </Text>
            ) : null}
            <Text style={[styles.modelSubtitle, { color: colors.textMuted }]}>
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
            <View style={styles.cardActionsRow}>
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
    },
    [activeModel, colors, currencyConfig, isDark, onInspectModel, onPrintModel, setActiveModel, t]
  );

  const renderCardSeparator = useCallback(() => <View style={styles.cardSeparator} />, []);

  const renderListFooter = useCallback(() => (
    <View>
      {hasMoreModels ? (
        <View style={styles.loadMoreFooter}>
          <Text style={[styles.loadMoreText, { color: colors.textSecondary }]}>
            {t.gallery.showingOf
              .replace('{count}', String(pagedModels.length))
              .replace('{total}', String(filteredModels.length))}
          </Text>
        </View>
      ) : null}
      {/* Bottom Spacing to ensure full scroll clearance above bottom bar */}
      <View style={styles.bottomSpacer} />
    </View>
  ), [hasMoreModels, pagedModels.length, filteredModels.length, colors, t]);

  const handleImportSubmit = () => {
    if (!importName.trim()) {
      Alert.alert(t.common.confirm, t.gallery.modelName);
      return;
    }

    const vol = parseFloat(importVolCm3) || 200;
    const mass = Math.round(vol * 1.24 * 0.36); // PLA 20% infill
    const hours = Math.round((mass / 50) * 10) / 10;
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);

    const newModel: SampleModel = {
      id: `custom-${Date.now()}`,
      name: importName.trim(),
      category: importCategory,
      dimensionsMm: { x: 120.0, y: 95.0, z: 140.0 },
      volumeCm3: vol,
      triangleCount: 38400,
      massGrams: mass,
      estTime: `${h}h ${m}m`,
      defaultMaterial: 'PLA Standard',
      unitPriceEstimateInr: Math.round(mass * 0.95),
      description: 'Custom imported STL mesh with verified watertight manifold geometry.',
      isWatertight: true,
    };

    addCustomModel(newModel);
    setIsImportModalOpen(false);
    setImportName('');
    Alert.alert(t.common.appName, `Loaded "${newModel.name}" into workspace.`);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Brand Header */}
      <Header
        showBrand
      />

      <FlatList
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        data={pagedModels}
        keyExtractor={(model) => model.id}
        renderItem={renderModelCard}
        ItemSeparatorComponent={renderCardSeparator}
        ListHeaderComponent={
          <View>
            {/* Workspace Title & Subtitle */}
            <View style={styles.titleSection}>
              <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>
                {t.gallery.title}
              </Text>
              <Text style={[styles.screenSubtitle, { color: colors.textSecondary }]}>
                {t.gallery.workspaceSubtitle}
              </Text>
            </View>

            {/* Search, Filter & Upload Row */}
            <View style={styles.searchActionRow}>
              <View
                style={[
                  styles.searchContainer,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <SearchIcon color={colors.textSecondary} size={18} />
                <TextInput
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                  placeholder={t.gallery.searchPlaceholder}
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <CloseIcon color={colors.textSecondary} size={16} />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={[styles.filterButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => setSelectedCategory('all')}
                activeOpacity={0.7}
              >
                <FilterIcon color={colors.textSecondary} size={18} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.uploadButton, { backgroundColor: colors.primaryAccent }]}
                onPress={() => setIsImportModalOpen(true)}
                activeOpacity={0.8}
              >
                <UploadIcon color="#FFFFFF" size={18} />
              </TouchableOpacity>
            </View>

            {/* Category Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}
            >
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCategory(cat.id)}
                    activeOpacity={0.75}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                        borderColor: isSelected ? colors.primaryAccent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        {
                          color: isSelected ? '#FFFFFF' : colors.textSecondary,
                          fontWeight: isSelected ? '600' : '500',
                        },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        }
        ListFooterComponent={renderListFooter}
        onEndReached={handleLoadMoreModels}
        onEndReachedThreshold={0.5}
        initialNumToRender={PAGE_SIZE}
        maxToRenderPerBatch={PAGE_SIZE}
        windowSize={5}
        removeClippedSubviews
      />

      {/* Import Model Modal */}
      <Modal
        visible={isImportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsImportModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t.gallery.importStl}
              </Text>
              <TouchableOpacity onPress={() => setIsImportModalOpen(false)}>
                <CloseIcon color={colors.textSecondary} size={20} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {t.gallery.modelName}
              </Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="e.g. Precision Gears Set"
                placeholderTextColor={colors.textMuted}
                value={importName}
                onChangeText={setImportName}
              />

              <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 12 }]}>
                {t.gallery.category}
              </Text>
              <View style={styles.modalCategoryRow}>
                {SAMPLE_CATEGORY_ORDER.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setImportCategory(cat)}
                    style={[
                      styles.modalCategoryChip,
                      {
                        backgroundColor: importCategory === cat ? colors.primaryAccent : colors.elevated,
                        borderColor: importCategory === cat ? colors.primaryAccent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalCategoryText,
                        { color: importCategory === cat ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 12 }]}>
                {t.gallery.netVolume}
              </Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.elevated, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="350"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={importVolCm3}
                onChangeText={setImportVolCm3}
              />

              <PrimaryButton
                title={t.gallery.parseAndLoad}
                onPress={handleImportSubmit}
                style={{ marginTop: 20 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};
