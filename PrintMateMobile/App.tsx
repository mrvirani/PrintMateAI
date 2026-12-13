import React, { useState } from 'react';
import { View, StatusBar, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/theme';
import { LanguageProvider } from './src/constants';
import { AppProvider, useApp, PrinterDevice } from './src/context/AppContext';
import { FixedBottomNavigation, MainTabId } from './src/components/navigation';
import { SampleModel } from './src/data/sampleModels';

// Screens
import {
  HomeScreen,
  GalleryScreen,
  InspectorScreen,
  EstimatorScreen,
  PrintersScreen,
  SettingsScreen,
  SplashScreen,
} from './src/screens';

// Modals
import {
  AddPrinterModal,
  ConfirmPrintModal,
  PrintProgressModal,
} from './src/components/printers';

const MainAppContent: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { activeModel, setActiveModel, printers, activePrinter } = useApp();

  const [activeTab, setActiveTab] = useState<MainTabId>('home');
  const [inspectingModel, setInspectingModel] = useState<SampleModel | null>(null);
  const [confirmingPrintModel, setConfirmingPrintModel] = useState<SampleModel | null>(null);
  const [monitoringPrinter, setMonitoringPrinter] = useState<PrinterDevice | null>(null);
  const [isAddPrinterOpen, setIsAddPrinterOpen] = useState<boolean>(false);

  const handleInspectModel = (model: SampleModel) => {
    setActiveModel(model);
    setInspectingModel(model);
  };

  const handlePrintModel = (model: SampleModel) => {
    setActiveModel(model);
    setConfirmingPrintModel(model);
  };

  const handlePrintStarted = (printerId: string, model: SampleModel) => {
    const p = printers.find((item) => item.id === printerId) || activePrinter;
    setMonitoringPrinter(p);
  };

  const renderActiveTabScreen = () => {
    // If user is currently inspecting a model (Screen B), render InspectorScreen
    if (inspectingModel) {
      return (
        <InspectorScreen
          onBack={() => setInspectingModel(null)}
          onQuote={(model) => {
            setActiveModel(model);
            setInspectingModel(null);
            setActiveTab('quotes');
          }}
          onPrint={(model) => {
            setConfirmingPrintModel(model);
          }}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            onNavigateToTab={(tab) => setActiveTab(tab)}
            onInspectModel={handleInspectModel}
            onPrintModel={handlePrintModel}
            onAddPrinterPress={() => setIsAddPrinterOpen(true)}
            onMonitorJobPress={() => {
              const activeP = printers.find((p) => p.status === 'printing' || p.status === 'paused') || activePrinter;
              setMonitoringPrinter(activeP);
            }}
          />
        );
      case 'models':
        return (
          <GalleryScreen
            onInspectModel={handleInspectModel}
            onPrintModel={handlePrintModel}
          />
        );
      case 'quotes':
        return (
          <EstimatorScreen
            activeModel={activeModel}
            onBack={() => setActiveTab('home')}
          />
        );
      case 'printers':
        return (
          <PrintersScreen
            onAddPrinterPress={() => setIsAddPrinterOpen(true)}
            onPrinterDetailsPress={(printer) => setMonitoringPrinter(printer)}
            onSendPrintPress={(printer) => setConfirmingPrintModel(activeModel)}
          />
        );
      case 'settings':
        return <SettingsScreen onBack={() => setActiveTab('home')} />;
      default:
        return (
          <GalleryScreen
            onInspectModel={handleInspectModel}
            onPrintModel={handlePrintModel}
          />
        );
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['left', 'right']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Body */}
      <View style={styles.screenContainer}>
        {renderActiveTabScreen()}
      </View>

      {/* Fixed Bottom Navigation Bar (Hidden only when inspecting in fullscreen viewer) */}
      {!inspectingModel && (
        <FixedBottomNavigation
          activeTab={activeTab}
          onTabPress={(tab) => {
            setInspectingModel(null);
            setActiveTab(tab);
          }}
        />
      )}

      {/* Add Printer Modal (Screen E) */}
      <AddPrinterModal
        visible={isAddPrinterOpen}
        onClose={() => setIsAddPrinterOpen(false)}
      />

      {/* Confirm Print Modal (Screen F) */}
      {confirmingPrintModel && (
        <ConfirmPrintModal
          visible={true}
          model={confirmingPrintModel}
          onClose={() => setConfirmingPrintModel(null)}
          onPrintStarted={handlePrintStarted}
        />
      )}

      {/* Print Progress Monitor Modal (Screen G) */}
      {monitoringPrinter && (
        <PrintProgressModal
          visible={true}
          printer={monitoringPrinter}
          onClose={() => setMonitoringPrinter(null)}
        />
      )}
    </SafeAreaView>
  );
};

export default function App(): React.JSX.Element {
  const [splashDone, setSplashDone] = useState(false);

  if (!splashDone) {
    return <SplashScreen onFinish={() => setSplashDone(true)} />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode="dark">
        <LanguageProvider initialLanguage="en">
          <AppProvider>
            <MainAppContent />
          </AppProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
});
