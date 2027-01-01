# Publishing blog posts and café books

Give each article a lowercase, hyphenated folder name under `content/blog/`. The folder name sets the article URL, such as `/blog/steeport-devlog/`. Put the title and placement in `index.md`. Write the introduction below the front matter.

```yaml
---
title: Steeport 開發日誌
language: zh-Hant
placement: window
---
```

- `window` uses the book at the window seat. `shelf` and `journal` use the two existing bookshelf props. Each slot holds one book. An optional `label` gives the toolbar a shorter name.
- `itinerary` publishes dated `NN-route.md` chapters at `/blog/<slug>/`. Use the same slug in Projects and add each date's coordinates in Maps.
- `web` lists the article at `/blog/` and gives it a shareable page. This is the default placement.
- `draft` keeps the article and its images out of the generated site.

Put each chapter in a numbered Markdown file, such as `01-floor-plan.md`. Each chapter can have `title` and `date` fields in its front matter. Use `YYYY-MM-DD` for dates. Put raster images in the article's `images/` folder. To add a caption, put the image on its own line and give it a Markdown title.

```markdown
![Floor plan with the window, bar and bookshelf](images/floor-plan.jpg 'The first floor plan.')
```

The café reader and the shareable page use the same chapter files. The reader's **Open shareable page** link opens the current chapter by its filename. Keep filenames stable once their links are shared.

To feature a development journal chapter in Finder's **Steeport** gallery, add `gallery.title` and `gallery.caption` in English to its front matter. Finder uses the chapter date, title, and first standalone image with its Chinese caption. Add a title and caption under `gallery.ko` for Korean and `gallery.de` for German. Missing translations default to English. See [the floor plan chapter](../content/blog/steeport-devlog/01-floor-plan.md).

## Article metadata

Read the production notes for [Making Notion Kit](../content/blog/making-notion-kit/index.md) and [Working at Tron Future](../content/blog/tron-future/index.md) for storyboards, prompts, and code examples.

Use `category` in the index front matter to group articles on `/blog/`. Choose the same `view` for each article in a category (`list` by default, or `gallery`). Gallery covers use a site-relative `cover` URL. Set `video: tokyo-2026` to embed the corresponding MP4 and use its JPEG poster from `public/films/`. A web article can use just the index body.

Set `city` to a key in the city table in `scripts/blog/metadata.ts` (default `hsinchu`). Coordinates are longitude then latitude. The desktop globe texture uses [Natural Earth](https://www.naturalearthdata.com/) 1:50m land polygons. Use `link` for a direct project destination without an article page, and `tags: [develop]` to label a video.

## Automatic table of contents

Use the same Markdown structure in every post. The front matter title is the page heading. Start sections with `##` and subsections with `###`.

```md
---
title: Field notes
category: Journal
---

## Equipment

### Camera

## Route
```

In a multi-file post, each chapter becomes a top-level entry. Its filename supplies the stable anchor (for example `#03-window-study`) and its front matter title supplies the label. Headings inside the chapter nest beneath it. A heading such as `## Camera` links to `#article--camera` in the index or `#03-window-study--camera` in that chapter. Repeated headings receive numeric suffixes. Headings in quotes, lists and code blocks are excluded. Pages without entries omit the sidebar.

## Model articles

Use `category: Models` in the front matter. Add `noindex: true` to keep the original model pages' crawler settings. To embed the interactive viewer, use a fenced `model` block containing the model key. The supported key is `leo`.

```model
leo
```

Two captioned Markdown images in the same paragraph form a comparison pair. See the [interactive viewer](../content/blog/leo-model/index.md) and [model development log](../content/blog/cat-archives/index.md).
