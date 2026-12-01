import assert from "node:assert/strict"
import test from "node:test"
import { RemoveDrafts } from "@quartz-community/remove-draft"
import { defaultProcessedContent } from "../plugins/vfile"
import { BuildCtx } from "../util/ctx"
import { FullSlug, SimpleSlug } from "../util/path"
import { filterContent } from "./filter"

test("outgoing metadata excludes unpublished slugs and preserves cached links for rebuilds", () => {
  const ctx = {
    argv: { verbose: false },
    cfg: { plugins: { filters: [RemoveDrafts()] } },
  } as BuildCtx
  const links = ["notes/hidden", "private/", "private", "public", "figure.canvas"] as SimpleSlug[]
  const published = defaultProcessedContent({ slug: "index" as FullSlug, links })
  const draft = defaultProcessedContent({
    slug: "notes/hidden" as FullSlug,
    frontmatter: { title: "Hidden", draft: true },
  })
  const draftIndex = defaultProcessedContent({
    slug: "private/index" as FullSlug,
    frontmatter: { title: "Private index", draft: "true" },
  })
  const publicPage = defaultProcessedContent({
    slug: "public" as FullSlug,
    frontmatter: { title: "Public", draft: false },
  })
  const pages = [published, draft, draftIndex, publicPage]

  const filtered = filterContent(ctx, pages)
  assert.deepEqual(
    filtered.map(([, file]) => file.data.slug),
    ["index", "public"],
  )
  assert.deepEqual(filtered[0][1].data.links, ["public", "figure.canvas"])
  assert.deepEqual(published[1].data.links, links)

  draft[1].data.frontmatter!.draft = false
  assert.deepEqual(filterContent(ctx, pages)[0][1].data.links, [
    "notes/hidden",
    "public",
    "figure.canvas",
  ])
})
