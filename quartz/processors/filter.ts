import { VFile } from "vfile"
import { BuildCtx } from "../util/ctx"
import { PerfTimer } from "../util/perf"
import { ProcessedContent } from "../plugins/vfile"
import { simplifySlug, stripSlashes } from "../util/path"

export function filterContent(ctx: BuildCtx, content: ProcessedContent[]): ProcessedContent[] {
  const { cfg, argv } = ctx
  const perf = new PerfTimer()
  let publishable = content
  const excludedSlugs = new Set<string>()
  for (const plugin of cfg.plugins.filters) {
    publishable = publishable.filter((item) => {
      if (plugin.shouldPublish(ctx, item)) return true
      const slug = item[1].data.slug
      if (slug !== undefined) excludedSlugs.add(stripSlashes(simplifySlug(slug)))
      if (argv.verbose) console.log(`[filter:${plugin.name}] ${slug}`)
      return false
    })
  }
  console.log(`Filtered out ${content.length - publishable.length} files in ${perf.timeSince()}`)
  if (excludedSlugs.size === 0) return publishable

  // Preserve links if a publishable file resolves to the same slug.
  for (const [, file] of publishable) {
    const { slug } = file.data
    if (slug !== undefined) excludedSlugs.delete(stripSlashes(simplifySlug(slug)))
  }

  // Link crawling runs before publication filters. Copy changed metadata so a
  // watch rebuild can restore the original links when a target is published.
  return publishable.map((item): ProcessedContent => {
    const [tree, file] = item
    const { links } = file.data
    if (!links) return item
    const publicLinks = links.filter((link) => !excludedSlugs.has(stripSlashes(link)))
    if (publicLinks.length === links.length) return item
    const copy = new VFile(file)
    copy.data = { ...file.data, links: publicLinks }
    return [tree, copy]
  })
}
