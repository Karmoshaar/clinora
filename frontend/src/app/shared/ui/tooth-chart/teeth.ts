/**
 * FDI two-digit notation: the first digit is the quadrant, the second the position from the middle.
 * Permanent teeth are quadrants 1-4 (positions 1-8), primary teeth 5-8 (positions 1-5).
 */
export type Dentition = 'permanent' | 'primary';

export type ToothShape = 'molar' | 'premolar' | 'canine' | 'incisor';

export interface Tooth {
  number: number;
  shape: ToothShape;
  /** Arabic name with the patient's own side, e.g. "رحى أولى سفلية يسرى". */
  name: string;
  /** 0 is the upper arch, 1 the lower. */
  arch: 0 | 1;
  /** Position along the arch, left to right as seen on screen. */
  column: number;
  x: number;
  y: number;
  rotation: number;
  labelX: number;
  labelY: number;
}

const PERMANENT_NAMES = [
  'قاطع مركزي',
  'قاطع جانبي',
  'ناب',
  'ضاحك أول',
  'ضاحك ثانٍ',
  'رحى أولى',
  'رحى ثانية',
  'ضرس العقل',
];
const PRIMARY_NAMES = ['قاطع مركزي', 'قاطع جانبي', 'ناب', 'رحى أولى', 'رحى ثانية'];

export function isValidFdi(number: number): boolean {
  const quadrant = Math.floor(number / 10);
  const position = number % 10;
  return (
    (quadrant >= 1 && quadrant <= 4 && position >= 1 && position <= 8) ||
    (quadrant >= 5 && quadrant <= 8 && position >= 1 && position <= 5)
  );
}

export function toothName(number: number): string {
  const quadrant = Math.floor(number / 10);
  const position = number % 10;
  const names = quadrant > 4 ? PRIMARY_NAMES : PERMANENT_NAMES;
  const upper = [1, 2, 5, 6].includes(quadrant);
  const patientRight = [1, 4, 5, 8].includes(quadrant);
  const side = `${upper ? 'علوي' : 'سفلي'} ${patientRight ? 'أيمن' : 'أيسر'}`;
  const primary = quadrant > 4 ? ' لبني' : '';
  return `${names[position - 1]}${primary}، ${side}`;
}

function shapeOf(position: number, dentition: Dentition): ToothShape {
  if (position === 3) return 'canine';
  if (position < 3) return 'incisor';
  if (dentition === 'primary') return 'molar';
  return position > 5 ? 'molar' : 'premolar';
}

/**
 * Lays the teeth on two arches, as a dentist facing the patient sees them: the patient's right
 * side is on the left of the screen. The page direction never changes this.
 */
export function layoutTeeth(dentition: Dentition): Tooth[] {
  const perQuadrant = dentition === 'primary' ? 5 : 8;
  // Screen order per arch: left quadrant then right quadrant.
  const quadrants = dentition === 'primary' ? [5, 6, 8, 7] : [1, 2, 4, 3];
  const teeth: Tooth[] = [];

  for (const arch of [0, 1] as const) {
    for (let column = 0; column < perQuadrant * 2; column++) {
      const onLeft = column < perQuadrant;
      const position = onLeft ? perQuadrant - column : column - perQuadrant + 1;
      const number = quadrants[arch * 2 + (onLeft ? 0 : 1)] * 10 + position;
      const angle = Math.PI * (1 - (column + 0.5) / (perQuadrant * 2));
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tilt = (Math.atan2(175 * cos, 215 * sin) * -180) / Math.PI;
      teeth.push({
        number,
        shape: shapeOf(position, dentition),
        name: toothName(number),
        arch,
        column,
        x: round(230 + 175 * cos),
        y: round(arch ? 305 + 215 * sin : 255 - 215 * sin),
        rotation: round(arch ? 180 - tilt : tilt),
        labelX: round(230 + 138 * cos),
        labelY: round((arch ? 305 + 178 * sin : 255 - 178 * sin) + 5),
      });
    }
  }
  return teeth;
}

const round = (value: number): number => Math.round(value * 10) / 10;

export const TOOTH_PATHS: Record<ToothShape, string> = {
  molar:
    'M-12-12Q-6-16 0-12Q6-16 12-12Q16-5 13 0Q16 6 11 11Q6 15 0 12Q-6 15-11 11Q-16 6-13 0Q-16-5-12-12Z',
  premolar: 'M-9-12Q0-17 9-12Q13-5 10 0Q12 8 6 11Q0 15-6 11Q-12 8-10 0Q-13-5-9-12Z',
  canine: 'M0-16Q10-9 9 3Q8 14 0 14Q-8 14-9 3Q-10-9 0-16Z',
  incisor: 'M-8-13Q0-16 8-13Q10 0 6 12Q0 15-6 12Q-10 0-8-13Z',
};

/** The grooves on chewing teeth, so molars read as molars. */
export const FISSURE_PATHS: Partial<Record<ToothShape, string>> = {
  molar: 'M-6-4Q0 1 6-4M0-1V6M-6 6Q0 2 6 6',
  premolar: 'M-5 0Q0 4 5 0',
};
