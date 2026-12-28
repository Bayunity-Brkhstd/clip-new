import type { TitleAnimationOption, TitleBoxStyleOption } from '../types';

export const CONCAT_FONTS = [
  'Space Grotesk',
  'Hanken Grotesk',
  'DM Serif Display',
  'Abril Fatface',
  'Bangers',
  'Permanent Marker',
  'Pacifico',
  'Lobster',
  'Caveat Brush',
  'Staatliches',
  'Black Ops One',
  'Londrina Solid',
  'Hammersmith One',
  'Secular One',
] as const;

export interface ConcatTextPreset {
  id: string;
  name: string;
  sample: string;
  font: string;
  accentColor: string;
  boxStyle: TitleBoxStyleOption;
  animation: TitleAnimationOption;
  letterSpacing: number;
  previewStyle: {
    color: string;
    background?: string;
    textShadow?: string;
    WebkitTextStroke?: string;
    border?: string;
  };
}

export interface ViralTitleCard {
  id: string;
  name: string;
  desc: string;
  lines: string[];
  font: string;
  accentColor: string;
  boxStyle: TitleBoxStyleOption;
  animation: TitleAnimationOption;
  letterSpacing: number;
  variant:
    | 'bracket_gold'
    | 'quote_teal'
    | 'quote_cyan'
    | 'cursor_type'
    | 'ransom_cutout'
    | 'cinema_bracket';
}

/**
 * CapCut-style stacked editorial & viral title cards matching user references.
 */
export const VIRAL_TITLE_CARDS: ViralTitleCard[] = [
  {
    id: 'vc_bracket_gold',
    name: 'Bracket Caption',
    desc: 'Strip putih + frame emas kiri',
    lines: ['Simple Caption', 'Type Here'],
    font: 'Hanken Grotesk',
    accentColor: '#f59e0b',
    boxStyle: 'highlight_box',
    animation: 'concat_plate',
    letterSpacing: 0.01,
    variant: 'bracket_gold',
  },
  {
    id: 'vc_quote_teal',
    name: 'Editorial Quote',
    desc: 'Tanda kutip teal + garis bawah',
    lines: ['“Add your best', 'caption here and let', 'your creativity shine.”'],
    font: 'Space Grotesk',
    accentColor: '#2dd4bf',
    boxStyle: 'quote_card',
    animation: 'concat_rise',
    letterSpacing: 0.01,
    variant: 'quote_teal',
  },
  {
    id: 'vc_quote_cyan',
    name: 'Cyan Quote',
    desc: 'Strip rapi + aksen cyan bawah',
    lines: ['"Dream big,', 'start small.', 'But never stop."'],
    font: 'Hanken Grotesk',
    accentColor: '#00d4e5',
    boxStyle: 'quote_card',
    animation: 'slide_up',
    letterSpacing: 0.01,
    variant: 'quote_cyan',
  },
  {
    id: 'vc_cursor_type',
    name: 'Type Cursor',
    desc: 'Ketik live + kursor blok putih',
    lines: ['last minu'],
    font: 'Space Grotesk',
    accentColor: '#ffffff',
    boxStyle: 'none',
    animation: 'type_reveal',
    letterSpacing: 0.02,
    variant: 'cursor_type',
  },
  {
    id: 'vc_ransom',
    name: 'Paper Cutout',
    desc: 'Potongan kertas miring viral',
    lines: ['Time for', 'a Break'],
    font: 'Londrina Solid',
    accentColor: '#f8fafc',
    boxStyle: 'highlight_box',
    animation: 'concat_bounce',
    letterSpacing: 0.02,
    variant: 'ransom_cutout',
  },
  {
    id: 'vc_cinema_bracket',
    name: 'Cinema Frame',
    desc: 'Caps tegas + braket putih kiri',
    lines: ['THE MOMENT', 'BEGINS WITH', 'ONE SCENE'],
    font: 'Staatliches',
    accentColor: '#ffffff',
    boxStyle: 'highlight_box',
    animation: 'concat_slam',
    letterSpacing: 0.05,
    variant: 'cinema_bracket',
  },
];

/**
 * Curated text presets adapted from jub0t/Concat:
 * src/crates/concat-host/src/text_presets/samples.rs
 */
export const CONCAT_TEXT_PRESETS: ConcatTextPreset[] = [
  {
    id: 'concat_dusk',
    name: 'Dusk',
    sample: 'DUSK',
    font: 'Staatliches',
    accentColor: '#ffe08a',
    boxStyle: 'none',
    animation: 'concat_rise',
    letterSpacing: 0.06,
    previewStyle: {
      color: '#ffe08a',
      textShadow: '2px 2px 0 #4a145a, 0 4px 12px rgba(194, 52, 139, 0.5)',
    },
  },
  {
    id: 'concat_open',
    name: 'Open Hollow',
    sample: 'OPEN',
    font: 'Londrina Solid',
    accentColor: '#ffffff',
    boxStyle: 'none',
    animation: 'concat_pop',
    letterSpacing: 0.04,
    previewStyle: {
      color: 'transparent',
      WebkitTextStroke: '1.5px #ffffff',
    },
  },
  {
    id: 'concat_glow',
    name: 'Amber Glow',
    sample: 'Glow',
    font: 'Pacifico',
    accentColor: '#ff9a1f',
    boxStyle: 'none',
    animation: 'neon_pulse',
    letterSpacing: 0.01,
    previewStyle: {
      color: '#fff3dd',
      textShadow: '0 0 8px #ff9a1fe6, 0 0 18px #ff9a1f8c',
    },
  },
  {
    id: 'concat_block',
    name: 'Block Cobalt',
    sample: 'BLOCK',
    font: 'Black Ops One',
    accentColor: '#5aa7ff',
    boxStyle: 'none',
    animation: 'concat_slam',
    letterSpacing: 0.04,
    previewStyle: {
      color: '#5aa7ff',
      textShadow: '3px 3px 0 #123d8a',
    },
  },
  {
    id: 'concat_cutout',
    name: 'Cut Out',
    sample: 'VIRAL',
    font: 'Bangers',
    accentColor: '#ffd400',
    boxStyle: 'none',
    animation: 'concat_bounce',
    letterSpacing: 0.05,
    previewStyle: {
      color: '#ffd400',
      WebkitTextStroke: '1px #111113',
      textShadow: '2px 2px 0 #111113',
    },
  },
  {
    id: 'concat_label',
    name: 'Red Label',
    sample: 'LABEL',
    font: 'Space Grotesk',
    accentColor: '#c1121f',
    boxStyle: 'highlight_box',
    animation: 'concat_plate',
    letterSpacing: 0.03,
    previewStyle: {
      color: '#ffffff',
      background: '#c1121f',
    },
  },
  {
    id: 'concat_mint',
    name: 'Mint Fresh',
    sample: 'MINT',
    font: 'Hanken Grotesk',
    accentColor: '#3ddc97',
    boxStyle: 'pill',
    animation: 'concat_fade',
    letterSpacing: 0.03,
    previewStyle: {
      color: '#d7fff1',
      textShadow: '1.5px 1.5px 0 #0f5132',
    },
  },
];
