# GetPatched art

[Download the kit](https://github.com/getpatched/art/archive/refs/heads/main.zip) · [Make a social post](https://github.com/getpatched/art/actions/workflows/art.yml) · [Browse packages](https://getpatched.dev/)

![Three GetPatched profile marks, a retro computer ad, a libgit2 security patch post, a package request ad and landscape variations](preview.png)

## Pick a ready-made image

| Collection | Contents |
| --- | --- |
| [Profiles](profiles/) | Blue, paper and orange avatars in 400 and 1024 px squares. The mark fits a circular crop. Includes a 1500 × 500 X header. |
| [Backports](ads/backports/) | A patched terminal and the GetPatched headline. Link to [the catalogue](https://getpatched.dev/). |
| [Package requests](ads/requests/) | A mended parcel inviting people to [request a package](https://getpatched.dev/requests). |
| [Example post](examples/libgit2/) | Five layouts, a draft caption, alt text and a source record for a specific libgit2 patch. |
| [Illustrations](assets/) | Three transparent PNGs and the original SVG brand mark. |

## Generate a post on GitHub

Open [Make a social post](https://github.com/getpatched/art/actions/workflows/art.yml), choose **Run workflow** on main and enter the source package name. For example, use `libgit2`, `CVE-2026-53584` and `ubuntu-focal-amd64`. Choose the thread, terminal or parcel illustration. Download **social-post** from the completed run. The artifact expires after 14 days. The workflow only creates files. Nothing is posted to a social network.

Use public inputs only. The workflow reads the [public recipe directory](https://getpatched.dev/recipes.json) by default. Turn off the live option to reproduce the bundled example. A blank patch selects a package overview. Choose the exact target and patch ID if the CVE occurs more than once. Use `unselected` as the target for historical patches with no selected target.

## Generate locally

Use Node.js 24 and npm from the repository root. The CLI uses the [13 December 2026 snapshot](data/recipes.json) unless you pass `--live`. After installation, offline rendering needs no credentials, model calls or system fonts.

```sh
npm ci --ignore-scripts
npm run post -- --list
npm run post -- --package libgit2 --patch CVE-2026-53584 --target ubuntu-focal-amd64
```

Open `out/` for all five images, `caption.txt`, `alt.txt` and `record.json`. Use a new directory for the next run. Its parent must exist. These examples show a live lookup, a single output format and a package overview.

```sh
npm run post -- --live --list --package curl
npm run post -- --live --package curl --patch CVE-2026-94266 --format x --art terminal --out curl-post
npm run post -- --package openssh --target debian-trixie-amd64 --out openssh-overview
```

| `--format` | PNG dimensions | Intended use |
| --- | --- | --- |
| `x` | 1600 × 900 | X landscape and wide previews |
| `facebook` | 1200 × 630 | Facebook and LinkedIn link artwork |
| `square` | 1080 × 1080 | Instagram and Facebook square posts |
| `instagram` | 1080 × 1350 | Instagram and Facebook portrait feeds |
| `tiktok` | 1080 × 1920 | TikTok photo posts, covers and Stories |

These are static image layouts. Check the placement preview before posting, especially for overlays, profile crops and ad-specific rules. See [X profile guidance](https://help.x.com/en/managing-your-account/how-to-customize-your-profile), [TikTok vertical creative guidance](https://ads.tiktok.com/business/en/guides/video-advertising-guide) and [Meta's ads guide](https://www.facebook.com/business/ads-guide).

## Review before sharing

The template uses the exact source name, recipe version, target, patch title and CVE list where available. The caption links to a commit on GitHub. Review the link and label before sharing. A CI baseline, a build compatibility change, a retired recipe and an unselected patch have distinct labels. A security patch record alone says nothing about APT availability or sponsor access. Check [release evidence](https://github.com/getpatched/docs/blob/main/guides/releases.md) separately before announcing availability.

## Maintain the kit

- Edit [the shared layout](scripts/design.mjs) for package posts or [the kit](scripts/kit.mjs) for ads and profile assets. Keep the three transparent originals in `assets/`.
- Run `npm test` to exercise the catalogue at preview scale and export a full-size example. Run `npm run kit` to regenerate the checked-in assets and preview. Inspect the result before committing. Rasterization may vary slightly by platform.
- To refresh the offline data, fetch the [public JSON](https://getpatched.dev/recipes.json), review the diff against `data/recipes.json`, update any changed example references and rerun the tests and kit. Live mode never modifies the snapshot.

## Credits

The [GetPatched mark](https://github.com/getpatched/platform/blob/caaa1e87a0ec1b798f9c1ce40aa1e5ffaffb02b4/site/brand-mark.svg) and [site](https://getpatched.dev/) supply the identity and headline. The terminal, parcel and thread illustrations were generated for this kit with OpenAI image generation. GetPatched contributions use the [MIT license](LICENSE). The [DM Sans](assets/fonts/dmsans-OFL.txt) and [DM Mono](assets/fonts/dmmono-OFL.txt) files come from [Google Fonts](https://github.com/google/fonts/tree/97b86ff6f36da243cc5de16185f9e82eebec2970/ofl) under the SIL Open Font License. Original package names and third-party marks belong to their owners.

## Themed release artwork

Choose **light** or **dark** in the workflow or add `--theme dark` to a CLI command. The default is light. Themes change the background and contrast independently of the illustration and format.

Platform uses a pinned revision of the same renderer to make downloadable [public media kits](https://getpatched.dev/media). Public announcement kits depend on verified public release evidence. Manual generation here remains available for recipe and historical records. Check each label before sharing.
