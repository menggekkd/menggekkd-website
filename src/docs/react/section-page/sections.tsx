import type { ReactElement } from 'react'
import { t, sectionDesc, unitLabel } from '../../i18n.ts'
import {
  groupBlogDocsByYear,
  groupDocsByRootFolder,
  groupWikiDocsByCategory,
  sortDocsByDateDesc,
  type SectionModelDoc,
} from '../../sectionModels.ts'
import { BlogTimeline } from './BlogTimeline.tsx'
import { BlogCard, DocCard, LabCard, ProjectCard, WikiCategory } from './cards.tsx'
import { FolderSidebar } from './FolderSidebar.tsx'
import { SectionFooter, SectionHeader } from './pageChrome.tsx'
import type { SectionPageProps } from './types.ts'

export function DocsSection({ docs, folders, section }: SectionPageProps): ReactElement {
  const { rootFolders, byFolder, uncategorized } = groupDocsByRootFolder(docs, folders)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${sectionDesc(section)} · ${docs.length} ${unitLabel('document', docs.length)}`} />
      <div className="dp-content-shell">
        <div className="dp-docs-layout">
          <FolderSidebar
            allLabel={t('folder.allDocs')}
            allCount={docs.length}
            byFolder={byFolder}
            folders={folders}
            iconSize="0.75rem"
            rootFolders={rootFolders}
            uncatIconSize="0.75rem"
            uncategorized={uncategorized}
          />
          <main className="dp-docs-main">
            <div className="dp-doc-list" id="dp-doc-grid">
              {docs.map(doc => <DocCard doc={doc} section={section} folderIds={doc.folders || []} key={doc.slug} />)}
            </div>
          </main>
        </div>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

export function BlogSection({ docs, folders, section }: SectionPageProps): ReactElement {
  const { sorted, byYear, years } = groupBlogDocsByYear(docs)
  const { rootFolders, byFolder, uncategorized } = groupDocsByRootFolder(sorted, folders)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('blog.subtitle')} · ${docs.length} ${unitLabel('post', docs.length)}`} />
      <div className="dp-content-shell">
        <div className="dp-blog-layout">
          <FolderSidebar
            allLabel={t('folder.allPosts')}
            allCount={docs.length}
            byFolder={byFolder}
            folders={folders}
            iconSize="0.7rem"
            rootFolders={rootFolders}
            uncatIconSize="0.7rem"
            uncategorized={uncategorized}
          />
          <main className="dp-blog-main" id="dp-blog-main">
            {years.map(year => (
              <section className="dp-blog-year" id={`blog-y-${year}`} key={year}>
                <h2 className="dp-blog-year-title">{year}</h2>
                <div className="dp-blog-grid">
                  {(byYear.get(year) || []).map(doc => <BlogCard doc={doc} section={section} key={doc.slug} />)}
                </div>
              </section>
            ))}
          </main>
          <BlogTimeline years={years} />
        </div>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

export function WikiSection({ docs, folders, section }: SectionPageProps): ReactElement {
  const { byCategory, uncategorized } = groupWikiDocsByCategory(docs, folders)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('wiki.subtitle')} · ${docs.length} ${unitLabel('entry', docs.length)}`} />
      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-wiki-grid">
            {[...byCategory.entries()].map(([category, items]) => (
              <WikiCategory category={category} docs={items} section={section} key={category} />
            ))}
            {uncategorized.length > 0 ? <WikiCategory category="Uncategorized" docs={uncategorized} section={section} icon="fa-solid fa-ellipsis" /> : null}
          </div>
        </section>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

export function LabSection({ docs, section }: { docs: SectionModelDoc[]; section: string }): ReactElement {
  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('lab.subtitle')} · ${docs.length} ${unitLabel('project', docs.length)}`} />
      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-lab-grid">
            {docs.map(doc => <LabCard doc={doc} section={section} key={doc.slug} />)}
          </div>
        </section>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

export function ProjectsSection({ docs, section }: { docs: SectionModelDoc[]; section: string }): ReactElement {
  const sorted = sortDocsByDateDesc(docs)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('projects.subtitle')} · ${docs.length} ${unitLabel('project', docs.length)}`} />
      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-projects-grid">
            {sorted.map(doc => <ProjectCard doc={doc} section={section} key={doc.slug} />)}
          </div>
        </section>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}
