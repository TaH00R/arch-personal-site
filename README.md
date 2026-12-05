# Arch-Themed Personal Site

## Editing the site


| To change | Edit |
| --- | --- |
| Blog posts | [content/blog/](content/blog/) |
| Music playlist, audio previews, and artwork | [assets/data/music.js](assets/data/music.js) |
| Projects | [assets/data/projects.js](assets/data/projects.js) |
| Skills | [assets/data/skills.js](assets/data/skills.js) |
| Short and full bios | [assets/data/about.js](assets/data/about.js) |
| Poems | [assets/data/poetry.js](assets/data/poetry.js) |
| Social links | [assets/data/socials.js](assets/data/socials.js) |
| Stats account settings | [assets/data/stats.js](assets/data/stats.js) |
| Home quote, system specs, and site identity | [assets/data/site.js](assets/data/site.js) |
| Terminal fortunes | [assets/data/fortunes.js](assets/data/fortunes.js) |

Add a project or track by copying an existing entry in its file. A track's `file` is the name shown in the terminal. Place the preview and artwork under `assets/audio/` and `assets/images/`, then set `src` and `art` to their paths from the site root.

## Writing a blog post

1. Create a file such as `content/blog/my-post.md`. The filename gives the post its URL, `/blogs/my-post/`, and its terminal command, `open my-post`.
2. Put the metadata at the top and write the rest in Markdown. The title is already displayed at the top of the page, so start sections with `##`.

   ```markdown
   ---
   title: "My post"
   date: "2026-12-05"
   description: "A short summary for the blog listing."
   tags: [Go, Systems]
   ---

   This is the opening paragraph.

   ## What I built

   Use **bold text**, lists, links, and fenced code blocks as usual.
   ```

3. Run `npm ci` after cloning, then run `npm run build:site` after editing posts. The build regenerates the post pages, the blog listing, and the terminal routes. Commit the Markdown and generated files together so the static host can serve them.

Run `npm run check:site` to verify the generated files are current. For a local preview, run `python -m http.server 8000` from the repository root and open `http://localhost:8000/blogs/`.

For media under `assets/`, use paths like `../../assets/images/photo.jpg` from a post. Use `## A heading {#stable-anchor}` to keep a heading link stable. Put a filename after a code fence language, as in `go main.go`, to label the code block. The existing posts show how to embed video and override the listing title, description, or tags when needed.

Keep a post's filename when editing it if you want its URL to stay the same. To remove a post, delete its Markdown file and rebuild. Rebuild after changing the site name, copyright year, or GitHub link so those values are reflected in the generated blog pages.
