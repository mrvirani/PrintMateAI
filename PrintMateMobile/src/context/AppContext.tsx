import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { SAMPLE_MODELS, SampleModel } from '../data/sampleModels';
import { storage } from '../utils/storage';

export type CurrencyCode = 'INR' | 'USD' | 'EUR';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rateToInr: number; // 1 USD = ~85 INR, 1 EUR = ~92 INR
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', rateToInr: 1 },
  USD: { code: 'USD', symbol: '$', rateToInr: 0.0118 },
  EUR: { code: 'EUR', symbol: '€', rateToInr: 0.0109 },
};

export interface SavedEstimate {
  id: string;
  invoiceNumber: string;
  clientName: string;
  modelName: string;
  date: string;
  totalAmountInr: number;
  filamentMassGrams: number;
  printDurationText: string;
  materialName: string;
}

export interface PrinterDevice {
  id: string;
  name: string;
  type: 'Bambu Lab LAN' | 'Klipper Moonraker' | 'OctoPrint Station' | 'PrusaLink';
  ip: string;
  port: number;
  status: 'ready' | 'printing' | 'paused' | 'offline';
  hotendTemp: number;
  targetHotend: number;
  bedTemp: number;
  targetBed: number;
  currentLayer: number;
  totalLayers: number;
  progressPercent: number;
  activeModelName?: string;
  timeRemaining?: string;
}

interface AppContextType {
  // Models
  models: SampleModel[];
  activeModel: SampleModel;
  setActiveModel: (model: SampleModel) => void;
  addCustomModel: (model: SampleModel) => void;

  // Printers
  printers: PrinterDevice[];
  activePrinterId: string;
  setActivePrinterId: (id: string) => void;
  activePrinter: PrinterDevice;
  addPrinter: (printer: Omit<PrinterDevice, 'id' | 'currentLayer' | 'totalLayers' | 'progressPercent'>) => void;
  startPrintJob: (printerId: string, model: SampleModel) => void;
  pausePrintJob: (printerId: string) => void;
  cancelPrintJob: (printerId: string) => void;
  setPrinterTemperatures: (printerId: string, hotendTarget: number, bedTarget: number) => void;

  // Currency
  currency: CurrencyCode;
  currencyConfig: CurrencyConfig;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (amountInInr: number) => string;

  // Estimates History
  savedEstimates: SavedEstimate[];
  saveEstimate: (estimate: Omit<SavedEstimate, 'id' | 'invoiceNumber' | 'date'>) => SavedEstimate;

  // Persisted Printing Defaults
  defaultMaterial: string;
  setDefaultMaterial: (material: string) => void;
  defaultInfill: number;
  setDefaultInfill: (infill: number) => void;
  defaultPrinter: string;
  setDefaultPrinter: (printer: string) => void;
}

const DEFAULT_PRINTERS: PrinterDevice[] = [
  {
    id: 'bambu-p1s',
    name: 'Bambu Lab P1S',
    type: 'Bambu Lab LAN',
    ip: '192.168.1.142',
    port: 8883,
    status: 'ready',
    hotendTemp: 24,
    targetHotend: 0,
    bedTemp: 24,
    targetBed: 0,
    currentLayer: 0,
    totalLayers: 420,
    progressPercent: 0,
  },
  {
    id: 'ender3-v3',
    name: 'Creality Ender-3 V3 KE',
    type: 'Klipper Moonraker',
    ip: '192.168.1.188',
    port: 7125,
    status: 'printing',
    hotendTemp: 215,
    targetHotend: 215,
    bedTemp: 60,
    targetBed: 60,
    currentLayer: 184,
    totalLayers: 320,
    progressPercent: 58,
    activeModelName: 'Batman Dark Knight Statue',
    timeRemaining: '1h 32m',
  },
  {
    id: 'prusa-mk4',
    name: 'Prusa MK4S Farm Unit',
    type: 'PrusaLink',
    ip: '192.168.1.205',
    port: 80,
    status: 'ready',
    hotendTemp: 22,
    targetHotend: 0,
    bedTemp: 23,
    targetBed: 0,
    currentLayer: 0,
    totalLayers: 250,
    progressPercent: 0,
  },
];

const INITIAL_ESTIMATES: SavedEstimate[] = [
  {
    id: 'est-1',
    invoiceNumber: 'PM-EST-202611-4821',
    clientName: 'Robu Maker Labs',
    modelName: 'Doctor Doom High-Detail Bust',
    date: '14 Nov 2026',
    totalAmountInr: 202.25,
    filamentMassGrams: 212,
    printDurationText: '4h 12m',
    materialName: 'PLA Standard',
  },
  {
    id: 'est-2',
    invoiceNumber: 'PM-EST-202611-3914',
    clientName: 'Pune Robotics Club',
    modelName: 'V6 Engine Block & Cylinders',
    date: '12 Nov 2026',
    totalAmountInr: 295.75,
    filamentMassGrams: 310,
    printDurationText: '6h 12m',
    materialName: 'ABS Engineering',
  },
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [models, setModels] = useState<SampleModel[]>(SAMPLE_MODELS);
  const [activeModel, setActiveModel] = useState<SampleModel>(SAMPLE_MODELS[0]);
  const [printers, setPrinters] = useState<PrinterDevice[]>(DEFAULT_PRINTERS);
  const [activePrinterId, setActivePrinterId] = useState<string>('bambu-p1s');
  const [currency, setCurrencyState] = useState<CurrencyCode>('INR');
  const [savedEstimates, setSavedEstimates] = useState<SavedEstimate[]>(INITIAL_ESTIMATES);

  // Persisted Defaults
  const [defaultMaterial, setDefaultMaterialState] = useState<string>('PLA');
  const [defaultInfill, setDefaultInfillState] = useState<number>(20);
  const [defaultPrinter, setDefaultPrinterState] = useState<string>('Bambu Lab P1S');

  // Load persisted user settings on app launch
  useEffect(() => {
    storage.getItem('@printmate:defaultMaterial').then((val) => {
      if (val) setDefaultMaterialState(val);
    });
    storage.getItem('@printmate:defaultInfill').then((val) => {
      if (val) {
        const parsed = parseInt(val, 10);
        if (!isNaN(parsed)) setDefaultInfillState(parsed);
      }
    });
    storage.getItem('@printmate:defaultPrinter').then((val) => {
      if (val) setDefaultPrinterState(val);
    });
    storage.getItem('@printmate:currency').then((val) => {
      if (val && (val === 'INR' || val === 'USD' || val === 'EUR')) {
        setCurrencyState(val as CurrencyCode);
      }
    });
    storage.getItem('@printmate:savedEstimates').then((val) => {
      if (val) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed) && parsed.length > 0) setSavedEstimates(parsed);
        } catch {}
      }
    });
  }, []);

  const setDefaultMaterial = (mat: string) => {
    setDefaultMaterialState(mat);
    storage.setItem('@printmate:defaultMaterial', mat);
  };

  const setDefaultInfill = (inf: number) => {
    setDefaultInfillState(inf);
    storage.setItem('@printmate:defaultInfill', String(inf));
  };

  const setDefaultPrinter = (pName: string) => {
    setDefaultPrinterState(pName);
    storage.setItem('@printmate:defaultPrinter', pName);
  };

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(code);
    storage.setItem('@printmate:currency', code);
  };

  const activePrinter = useMemo(() => {
    return printers.find((p) => p.id === activePrinterId) || printers[0];
  }, [printers, activePrinterId]);

  const currencyConfig = useMemo(() => {
    return CURRENCIES[currency];
  }, [currency]);

  const formatPrice = (amountInInr: number): string => {
    const converted = amountInInr * currencyConfig.rateToInr;
    return `${currencyConfig.symbol}${converted.toFixed(2)}`;
  };

  const addCustomModel = (model: SampleModel) => {
    setModels((prev) => [model, ...prev]);
    setActiveModel(model);
  };

  const addPrinter = (printerData: Omit<PrinterDevice, 'id' | 'currentLayer' | 'totalLayers' | 'progressPercent'>) => {
    const newPrinter: PrinterDevice = {
      ...printerData,
      id: `printer-${Date.now()}`,
      currentLayer: 0,
      totalLayers: 300,
      progressPercent: 0,
    };
    setPrinters((prev) => [...prev, newPrinter]);
    setActivePrinterId(newPrinter.id);
  };

  const startPrintJob = (printerId: string, model: SampleModel) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === printerId) {
          return {
            ...p,
            status: 'printing',
            activeModelName: model.name,
            currentLayer: 1,
            progressPercent: 1,
            targetHotend: 220,
            hotendTemp: 220,
            targetBed: 60,
            bedTemp: 60,
            timeRemaining: model.estTime,
          };
        }
        return p;
      })
    );
  };

  const pausePrintJob = (printerId: string) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === printerId) {
          const nextStatus = p.status === 'paused' ? 'printing' : 'paused';
          return { ...p, status: nextStatus };
        }
        return p;
      })
    );
  };

  const cancelPrintJob = (printerId: string) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === printerId) {
          return {
            ...p,
            status: 'ready',
            activeModelName: undefined,
            currentLayer: 0,
            progressPercent: 0,
            targetHotend: 0,
            targetBed: 0,
            timeRemaining: undefined,
          };
        }
        return p;
      })
    );
  };

  const setPrinterTemperatures = (printerId: string, hotendTarget: number, bedTarget: number) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === printerId) {
          return {
            ...p,
            targetHotend: hotendTarget,
            hotendTemp: hotendTarget > 0 ? hotendTarget : 25,
            targetBed: bedTarget,
            bedTemp: bedTarget > 0 ? bedTarget : 24,
          };
        }
        return p;
      })
    );
  };

  const saveEstimate = (data: Omit<SavedEstimate, 'id' | 'invoiceNumber' | 'date'>): SavedEstimate => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const now = new Date();
    const day = now.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dateStr = `${day} ${months[now.getMonth()]} ${now.getFullYear()}`;

    const newEstimate: SavedEstimate = {
      ...data,
      id: `est-${Date.now()}`,
      invoiceNumber: `PM-EST-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${randomSuffix}`,
      date: dateStr,
    };

    setSavedEstimates((prev) => {
      const updated = [newEstimate, ...prev];
      storage.setItem('@printmate:savedEstimates', JSON.stringify(updated));
      return updated;
    });
    return newEstimate;
  };

  const value = useMemo(
    () => ({
      models,
      activeModel,
      setActiveModel,
      addCustomModel,
      printers,
      activePrinterId,
      setActivePrinterId,
      activePrinter,
      addPrinter,
      startPrintJob,
      pausePrintJob,
      cancelPrintJob,
      setPrinterTemperatures,
      currency,
      currencyConfig,
      setCurrency,
      formatPrice,
      savedEstimates,
      saveEstimate,
      defaultMaterial,
      setDefaultMaterial,
      defaultInfill,
      setDefaultInfill,
      defaultPrinter,
      setDefaultPrinter,
    }),
    [
      models,
      activeModel,
      printers,
      activePrinterId,
      activePrinter,
      currency,
      currencyConfig,
      savedEstimates,
      defaultMaterial,
      defaultInfill,
      defaultPrinter,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

