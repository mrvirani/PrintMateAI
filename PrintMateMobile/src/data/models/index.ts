import { DOCTOR_DOOM_BASE64 } from './doctorDoom';
import { BATMAN_BASE64 } from './batman';
import { GERALT_BASE64 } from './geralt';
import { DEADPOOL_BASE64 } from './deadpool';
import { ROCKET_BASE64 } from './rocket';
import { DONATELLO_BASE64 } from './donatello';

export function getModelBase64(id: string): string {
  switch (id) {
    case 'doctor-doom':
      return DOCTOR_DOOM_BASE64;
    case 'batman-dark-knight':
      return BATMAN_BASE64;
    case 'geralt-assembled':
      return GERALT_BASE64;
    case 'deadpool-buddy':
      return DEADPOOL_BASE64;
    case 'rocket-raccoon':
      return ROCKET_BASE64;
    case 'donatello-ninja':
      return DONATELLO_BASE64;
    default:
      return DOCTOR_DOOM_BASE64;
  }
}

