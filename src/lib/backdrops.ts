export interface StudioBackdrop {
  id: string;
  label: string;
  description: string;
  src: string;
  defaultDarkText: boolean;
}

export const STUDIO_BACKDROPS: StudioBackdrop[] = [
  {
    id: 'slate',
    label: 'Architectural Slate',
    description: 'Brushed steel & stone daylight',
    src: '/src/assets/images/backdrop_architectural_slate_1798195732670.jpg',
    defaultDarkText: false,
  },
  {
    id: 'workspace',
    label: 'Editorial Desk',
    description: 'Minimal concrete studio flatlay',
    src: '/src/assets/images/backdrop_studio_workspace_1798195730146.jpg',
    defaultDarkText: false,
  },
  {
    id: 'botanical',
    label: 'Limestone Botanical',
    description: 'Warm sunlit plaster shadows',
    src: '/src/assets/images/backdrop_editorial_botanical_1798195730438.jpg',
    defaultDarkText: false,
  },
  {
    id: 'prism',
    label: 'Frosted Prism',
    description: 'Ribbed architectural glass',
    src: '/src/assets/images/backdrop_abstract_prism_1798195729746.jpg',
    defaultDarkText: false,
  },
];

export const CURATED_ACCENTS = [
  { hex: '#1D4ED8', name: 'Cobalt' },
  { hex: '#0F766E', name: 'Teal' },
  { hex: '#334155', name: 'Slate' },
  { hex: '#B45309', name: 'Amber' },
  { hex: '#BE123C', name: 'Crimson' },
  { hex: '#15803D', name: 'Forest' },
];
