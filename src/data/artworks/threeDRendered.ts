import type { Artwork } from './types.ts'

export const threeDRenderedArtworks: Artwork[] = [
  {
        id: 'aw-20241005-001',
        url: '/artworks/3dworks/before-and-after_rendering/rendered/Pancake_Rendered.webp',
        thumbnail: '/artworks/3dworks/before-and-after_rendering/rendered/Pancake_Rendered.webp',
        title: {
          en: 'Pancake',
          zh: '薄饼'
        },
        description: {
          en: 'Do you like pancake?',
          zh: '你喜欢薄饼吗？'
        },
        date: '2024-10-05',
        category: '3d',
        aspectRatio: 16 / 9,
        featured: false,
        tags: ['3d', 'blender', 'cycles', 'pbr'],
        externalUrl: [
          'https://www.pixiv.net/artworks/123049944',
          'https://www.artstation.com/artwork/0llonw',
        ]
      },
  {
        id: 'aw-20240414-001',
        url: '/artworks/3dworks/before-and-after_rendering/rendered/Cake_Rendered.webp',
        thumbnail: '/artworks/3dworks/before-and-after_rendering/rendered/Cake_Rendered.webp',
        title: {
          en: '2024 - Happy birthday to me',
          zh: '2024 - 祝我生日快乐'
        },
        description: {
          en: 'Cake model by MengGe_KKD, Inkling boy model by Nintendo, John Sandwich',
          zh: '蛋糕模型来自萌哥坑坑哒，Inkling boy 模型来自 Nintendo, John Sandwich'
        },
        date: '2024-04-14',
        category: '3d',
        aspectRatio: 16 / 9,
        featured: false,
        tags: ['3d', 'blender', 'cycles', 'pbr'],
        externalUrl: [
          'https://www.pixiv.net/artworks/117815777',
          'https://www.artstation.com/artwork/6Nramw'
        ]
      }
]
