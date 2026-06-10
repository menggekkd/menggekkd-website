/**
 * work-process.ts — Work Process gallery data source
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all work process comparisons.
 */

import type { LocalizedString } from './i18n.ts'
import type { IProcessLayer } from '../shared/contracts/portfolio.ts'

export interface IWorkProcess {
  id: string
  title: LocalizedString
  description: LocalizedString
  date: string
  category: 'illustrations' | '3d' | 'videos'
  tags?: string[]
  layers: IProcessLayer[]
  hidden?: boolean      // admin tombstone for suppressing built-in fallback items
}

export const workProcesses: IWorkProcess[] = [
  {
    id: 'wp-silencer',
    title: {
      en: 'Silencer Internal Components',
      zh: '消音器内部构造'
    },
    description: {
      en: 'Compare wireframe, solid view, and final render.',
      zh: '线框、白模与渲染图的阶段对比。'
    },
    date: '2025-08-29',
    category: '3d',
    tags: ['Blender'],
    layers: [
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/SilencerInternalComponents_Wireframe.webp', label: { en: 'Wireframe', zh: '线框' }, zIndex: 1 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/SilencerInternalComponents_Solid.webp', label: { en: 'Solid', zh: '实体' }, zIndex: 2 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/SilencerInternalComponents_Rendered.webp', label: { en: 'Rendered', zh: '渲染' }, zIndex: 3 },
    ]
  },
  {
    id: 'wp-bmo',
    title: {
      en: 'BMO',
      zh: 'BMO'
    },
    description: {
      en: 'From wireframe to material render.',
      zh: '从线框到材质渲染的制作阶段。'
    },
    date: '2024-11-20',
    category: '3d',
    tags: ['Blender'],
    layers: [
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/BMO_Solid.webp', label: { en: 'Solid', zh: '实体' }, zIndex: 1 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/BMO_Rendered.webp', label: { en: 'Rendered', zh: '渲染' }, zIndex: 2 },
    ]
  },
  {
    id: 'wp-pomni',
    title: {
      en: 'Pomni',
      zh: '帕姆尼'
    },
    description: {
      en: 'Compare wireframe, solid view, rig, and final render.',
      zh: '线框、白模、绑定控件与渲染图的阶段对比。'
    },
    date: '2024-07-03',
    category: '3d',
    tags: ['Blender'],
    layers: [
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/Pomni_Wireframe.webp', label: { en: 'Wireframe', zh: '线框' }, zIndex: 1 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/Pomni_Solid.webp', label: { en: 'Solid', zh: '实体' }, zIndex: 2 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rig-controller/Pomni_RigController.webp', label: { en: 'Rig Controller', zh: '绑定控件' }, zIndex: 3 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/Pomni_Rendered.webp', label: { en: 'Rendered', zh: '渲染' }, zIndex: 4 },
    ]
  },
  {
    id: 'wp-pancake',
    title: {
      en: 'Pancake',
      zh: '薄饼'
    },
    description: {
      en: 'Compare wireframe, solid view, and final render.',
      zh: '线框、白模与渲染图的阶段对比。'
    },
    date: '2024-10-05',
    category: '3d',
    tags: ['Blender'],
    layers: [
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/Pancake_Wireframe.webp', label: { en: 'Wireframe', zh: '线框' }, zIndex: 1 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/Pancake_Solid.webp', label: { en: 'Solid', zh: '实体' }, zIndex: 2 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/Pancake_Rendered.webp', label: { en: 'Rendered', zh: '渲染' }, zIndex: 3 },
    ]
  },
  {
    id: 'wp-cake',
    title: {
      en: 'Cake',
      zh: '蛋糕'
    },
    description: {
      en: 'Compare form and material treatment across stages.',
      zh: '对比不同制作阶段的形体和材质表现。'
    },
    date: '2024-04-14',
    category: '3d',
    tags: ['Blender'],
    layers: [
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/wireframe/Cake_Wireframe.webp', label: { en: 'Wireframe', zh: '线框' }, zIndex: 1 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/solid/Cake_Solid.webp', label: { en: 'Solid', zh: '实体' }, zIndex: 2 },
      { imageUrl: '/artworks/3dworks/before-and-after_rendering/rendered/Cake_Rendered.webp', label: { en: 'Rendered', zh: '渲染' }, zIndex: 3 },
    ]
  }
]
