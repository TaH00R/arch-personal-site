# Arch-Themed Personal Site

## Editing the site


| To change | Edit |
| --- | --- |
| Blog posts | [content/blog/](content/blog/) |
| Music playlist, audio previews, and artwork | [assets/data/music.js](assets/data/music.js) |
| Projects | [assets/data/projects.js](assets/data/projects.js) |
| Skills | [assets/data/skills.js](assets/data/skills.js) |
| Short and full bios, experience, and education | [assets/data/about.js](assets/data/about.js) |
| Poems | [assets/data/poetry.js](assets/data/poetry.js) |
| Social links | [assets/data/socials.js](assets/data/socials.js) |
| Stats account settings | [assets/data/stats.js](assets/data/stats.js) |
| Home quote, system specs, and site identity | [assets/data/site.js](assets/data/site.js) |
| Terminal fortunes | [assets/data/fortunes.js](assets/data/fortunes.js) |

Add a project or track by copying an existing entry in its file. The desktop windows, the terminal, and the mobile page all read from these files, so a change shows up everywhere. A track's `file` is the name shown in the terminal. Place the preview and artwork under `assets/audio/` and `assets/images/`, then set `src` and `art` to their paths from the site root.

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

For a series, put the landing page in `content/blog/my-series/index.md` and chapters beside it, such as `chapter-one.md`. These generate `/blogs/my-series/` and `/blogs/my-series/chapter-one/`. Only the landing page appears in the blog listing. The same directory convention works for deeper sections. Use the full slug in terminal commands, such as `open my-series/chapter-one`.

For media under `assets/`, use paths like `/assets/images/photo.jpg` at any article depth. Use `## A heading {#stable-anchor}` to keep a heading link stable. Put a filename after a code fence language, as in `go main.go`, to label the code block. The existing posts show how to embed video and override the listing title, description, or tags when needed.

Keep a post's filename when editing it if you want its URL to stay the same. To remove a post, delete its Markdown file and rebuild. Rebuild after changing the site name, copyright year, or GitHub link so those values are reflected in the generated blog pages.

## WakaTime stats

1. Sign in and generate a [personal WakaTime OAuth token](https://wakatime.com/oauth). If you use an OAuth app instead, request the `read_summaries` scope.
2. Store the token as `WAKATIME_ACCESS_TOKEN` in the server's environment variables. Use the Vercel project settings for a hosted deployment or `.env.local` with `vercel dev` for local testing. This replaces the site's `WAKATIME_API_KEY` setting.
3. Redeploy and open `/stats/`. The WakaTime card reads the last seven days through the site's `/api/wakatime` route.

## GitHub stats

The GitHub card reads `/api/github`, which Vercel caches for an hour so visitors do not hit GitHub's limit of 60 anonymous requests an hour per IP. It works without setup. To raise the server's own limit, set `GITHUB_TOKEN` in the Vercel project settings to a fine-grained token with public read-only access.

## Editing JavaScript

- [Terminal](assets/js/terminal/) contains prompt output, filesystem commands, site commands, and simulated system commands.
- [Desktop](assets/js/desktop/) contains window controls, drag and resize behavior, the music player, viewers, and workspace menus.
- [Stats](assets/js/stats/) separates service requests in `api/` from card and chart rendering in `views/`.

Preview these browser modules over HTTP with `python -m http.server 8000` or `vercel dev`.
