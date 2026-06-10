import type { SectionModelDoc, SectionModelFolder } from '../../sectionModels.ts'

export interface SectionPageProps {
  section: string
  docs: SectionModelDoc[]
  folders: SectionModelFolder[]
}
