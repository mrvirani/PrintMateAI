export interface PrinterPresetModel {
  id: string;
  brand: 'Bambu Lab' | 'Creality' | 'Anycubic' | 'Elegoo' | 'Prusa' | 'Others';
  modelName: string;
  defaultProtocol: 'Bambu Lab LAN' | 'Klipper Moonraker' | 'OctoPrint Station' | 'PrusaLink';
  buildVolumeMm: { x: number; y: number; z: number };
  defaultPort: number;
}

export const PRINTER_BRANDS: Array<{
  id: PrinterPresetModel['brand'];
  name: string;
}> = [
  { id: 'Bambu Lab', name: 'Bambu Lab' },
  { id: 'Creality', name: 'Creality' },
  { id: 'Anycubic', name: 'Anycubic' },
  { id: 'Elegoo', name: 'Elegoo' },
  { id: 'Prusa', name: 'Prusa' },
  { id: 'Others', name: 'Others' },
];

export const PRINTER_PRESETS: PrinterPresetModel[] = [
  // Bambu Lab
  {
    id: 'bambu-p1s',
    brand: 'Bambu Lab',
    modelName: 'Bambu Lab P1S',
    defaultProtocol: 'Bambu Lab LAN',
    buildVolumeMm: { x: 256, y: 256, z: 256 },
    defaultPort: 8883,
  },
  {
    id: 'bambu-x1c',
    brand: 'Bambu Lab',
    modelName: 'Bambu Lab X1-Carbon',
    defaultProtocol: 'Bambu Lab LAN',
    buildVolumeMm: { x: 256, y: 256, z: 256 },
    defaultPort: 8883,
  },
  {
    id: 'bambu-a1',
    brand: 'Bambu Lab',
    modelName: 'Bambu Lab A1',
    defaultProtocol: 'Bambu Lab LAN',
    buildVolumeMm: { x: 256, y: 256, z: 256 },
    defaultPort: 8883,
  },
  {
    id: 'bambu-a1-mini',
    brand: 'Bambu Lab',
    modelName: 'Bambu Lab A1 Mini',
    defaultProtocol: 'Bambu Lab LAN',
    buildVolumeMm: { x: 180, y: 180, z: 180 },
    defaultPort: 8883,
  },

  // Creality
  {
    id: 'creality-ender-3-v3',
    brand: 'Creality',
    modelName: 'Creality Ender-3 V3 KE',
    defaultProtocol: 'Klipper Moonraker',
    buildVolumeMm: { x: 220, y: 220, z: 250 },
    defaultPort: 7125,
  },
  {
    id: 'creality-k1-max',
    brand: 'Creality',
    modelName: 'Creality K1 Max High-Speed',
    defaultProtocol: 'Klipper Moonraker',
    buildVolumeMm: { x: 300, y: 300, z: 300 },
    defaultPort: 7125,
  },

  // Anycubic
  {
    id: 'anycubic-kobra-3',
    brand: 'Anycubic',
    modelName: 'Anycubic Kobra 3 Combo',
    defaultProtocol: 'OctoPrint Station',
    buildVolumeMm: { x: 250, y: 250, z: 260 },
    defaultPort: 80,
  },

  // Elegoo
  {
    id: 'elegoo-neptune-4',
    brand: 'Elegoo',
    modelName: 'Elegoo Neptune 4 Pro',
    defaultProtocol: 'Klipper Moonraker',
    buildVolumeMm: { x: 225, y: 225, z: 265 },
    defaultPort: 7125,
  },

  // Prusa
  {
    id: 'prusa-mk4s',
    brand: 'Prusa',
    modelName: 'Prusa MK4S Farm Unit',
    defaultProtocol: 'PrusaLink',
    buildVolumeMm: { x: 250, y: 210, z: 220 },
    defaultPort: 80,
  },

  // Others
  {
    id: 'voron-2-4',
    brand: 'Others',
    modelName: 'Voron 2.4 Custom 350',
    defaultProtocol: 'Klipper Moonraker',
    buildVolumeMm: { x: 350, y: 350, z: 350 },
    defaultPort: 7125,
  },
];

