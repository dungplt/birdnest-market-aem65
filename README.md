# birdnest-market-aem65

The AEM 6.5 pages of Birdnest Market, a marketplace for swiftlet nest (yến) trade.
The backend is in `birdnest-market-java8`.

Stack: AEM 6.5.24, Java 11, Maven, Core WCM Components 2.30.4, TypeScript and CSS with esbuild,
Playwright.

## 1. Projects

One repo holds four AEM projects. Each project has only the modules that it needs.

| Project | Purpose | Site |
| --- | --- | --- |
| `aem-common` | Shared header, footer, language switch, texts, styles | None |
| `aem-market` | Customer site | `/content/birdnest-market` |
| `aem-seller-portal` | Pages for sellers | `/content/birdnest-seller-portal` |
| `aem-admin-portal` | Pages for admins | `/content/birdnest-admin-portal` |

| Module | Holds |
| --- | --- |
| `core` | Java code (an OSGi bundle) |
| `ui.apps` | Components, texts, client libraries |
| `ui.apps.structure` | Only in `aem-common`. The build uses it to check the `ui.apps` packages |
| `ui.frontend` | TypeScript and CSS. The build writes the result into `ui.apps` |
| `ui.config` | AEM settings |
| `ui.content` | Template and first pages |
| `ui.tests` | Playwright tests |
| `all` | One package that holds the other packages of the project |

## 2. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| JDK | 11 | `java -version` |
| Maven | 3.9 | `mvn -v` |
| AEM author | 6.5.24, on port 4502 | <http://localhost:4502> |
| Core WCM Components | 2.30.4 or a later 2.x | See the command below |

Start AEM from its folder (for example `~/aem-sdk`), if it does not run:

```bash
crx-quickstart/bin/start
```

The start can take some minutes. AEM is ready when this command prints `200`:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4502/libs/granite/core/content/login.html
```

Stop it with `crx-quickstart/bin/stop`.

The customer site shows posts from the backend `birdnest-market-java8`. Start it with the `dev`
profile on port 8080. Its README has the steps. Without it, the pages show "The posts are not
available now".

Maven installs its own Node.js and npm. You do not need them on your machine.

This command shows the installed version of the Core WCM Components. Replace the login if your
local AEM has another one:

```bash
curl -s -u admin:admin http://localhost:4502/crx/packmgr/list.jsp | grep -o '"pid":"adobe/cq60:core.wcm.components.content:[^"]*"'
```

If it prints nothing, install `core.wcm.components.all` in Package Manager first.

## 3. Build and deploy

Build all projects and run the Java unit tests. This does not contact AEM:

```bash
mvn clean install
```

Build all projects and install them on the local author:

```bash
mvn clean install -PautoInstallSinglePackage
```

Deploy one project alone. `aem-common` must be on the author already:

```bash
mvn clean install -PautoInstallSinglePackage -pl :aem-market.all -am
```

Use `:aem-common.all`, `:aem-seller-portal.all`, or `:aem-admin-portal.all` for the other projects.

Notes:

- Do not use the Maven option `-T`. The packages must be installed in order.
- Maven waits until AEM is ready before each upload. After the last one, AEM needs some more seconds.
  Then open a page.
- For another author, set the options `-Daem.host`, `-Daem.port`, `-Dvault.user`, and
  `-Dvault.password`. The deploy and the tests use HTTP, so the password is readable on the
  network. Use an SSH tunnel for an author on another machine. Do not write a login into a file of this repo.

## 4. Open the pages

| Site | As a visitor | In the page editor |
| --- | --- | --- |
| Customer | <http://localhost:4502/content/birdnest-market.html?wcmmode=disabled> | <http://localhost:4502/editor.html/content/birdnest-market/en.html> |
| Seller | <http://localhost:4502/content/birdnest-seller-portal.html?wcmmode=disabled> | <http://localhost:4502/editor.html/content/birdnest-seller-portal/en.html> |
| Admin | <http://localhost:4502/content/birdnest-admin-portal.html?wcmmode=disabled> | <http://localhost:4502/editor.html/content/birdnest-admin-portal/en.html> |

The site address opens the English home page. The author asks for an AEM login on each page.

The customer site has more pages below `en` and `vi`: `posts.html` (all posts), `post.html?id=<id>`
(one post), and `store.html?id=<id>` (one seller).

### Components for authors

Open a page of the customer site in the page editor. These components are in the group
`Birdnest Market`:

| Component | Use |
| --- | --- |
| Post List | Posts from the backend. The dialog has three tabs. Posts: grid or carousel, which posts, by which tags, in which order, and if search, filters, sort and pages show. Layout: columns and rows on desktop and mobile. Button: text and link of the button to all posts. Use one list with these tools on a page. |
| Post Detail, Post Search | They have no settings. |
| Carousel | The advertisements. Each item is one banner. Add a banner with "Add" in its dialog. It moves by itself only when you turn that on. |
| Teaser | One banner: image, title, text and button. |
| Title | A title as text or as a link. The color is a color code, for example `#1E5631`. The tab Styles sets font and size. To add a choice, add a style to the title policy in `aem-market/ui.content` and a rule to `site.css`. |
| Text, Image | Normal content. |

### Address of the backend

The pages call `http://localhost:8080`. To change it, open
<http://localhost:4502/system/console/configMgr>, find `Birdnest Market - Backend`, and set `API
address`. The backend must allow the address of AEM (CORS). Before a site goes public, set the
`https://` address of the real backend there: with the default, each visitor's browser calls the
computer of the visitor.

## 5. Tests

The Java unit tests run in each build. The Playwright tests need the deployed pages on a running
author. The first run downloads one Chromium browser.

All sites:

```bash
mvn verify -Pui-tests -pl :aem-market.ui.tests,:aem-seller-portal.ui.tests,:aem-admin-portal.ui.tests
```

One site:

```bash
mvn verify -Pui-tests -pl :aem-market.ui.tests
```

The tests of the three sites share their code in `aem-market/ui.tests/shared`.

These tests need AEM but no backend. One more test, `browseFlow`, uses the real backend. It needs at
least one post, and it only reads:

```bash
BACKEND_URL=http://localhost:8080 mvn verify -Pui-tests -pl :aem-market.ui.tests
```

The tests use the local AEM defaults. Set `AEM_URL`, `AEM_USER`, and `AEM_PASSWORD` for another
author.

## 6. Add a text in two languages

1. Add the key to `en.json` and `vi.json`. Texts of all sites are in
   `aem-common/ui.apps/src/main/content/jcr_root/apps/birdnest-common/i18n` (key `birdnest.`). Texts
   of the customer site are in `aem-market/ui.apps/src/main/content/jcr_root/apps/birdnest-market/i18n`
   (key `market.`).
2. Use it in HTL: `${'birdnest.my.key' @ i18n, locale=currentPage.language.toString}`.
3. Deploy the project of the file.

The language comes from the page (`jcr:language`), not from the browser.

## 7. Common problems

| Problem | Cause and fix |
| --- | --- |
| `Run Maven with JDK 11.` | Set `JAVA_HOME` to a JDK 11. |
| The deploy shows `Bundles starting/stopping` and waits | AEM is still busy with the package before. Maven goes on when AEM is ready. |
| A part of the home page that you deleted comes back | Each deploy adds the parts that are missing. Delete the part also in `aem-market/ui.content`. |
| The parts of the home page are in the wrong order | This can happen when a deploy adds parts to a home page that already exists. Run the commands below one time, or move the parts in the page editor. |
| Package Manager shows a missing dependency | Install the Core WCM Components, or deploy `aem-common` first. |
| A link that you typed in a dialog is not saved | AEM keeps a typed link only when you leave the field. Press Tab, then save. |
| A change in `ui.content` does not appear | A deploy does not overwrite pages that exist, so your edits stay. Delete the page in AEM, then deploy again. |
| The site address shows "This page redirects to" | You are in edit mode. Add `?wcmmode=disabled` to the address. |

Order of the home page parts (replace the login if your AEM has another one):

```bash
for l in en vi; do for n in banners search newesttitle newest free; do curl -s -o /dev/null -u admin:admin -F ':order=last' "http://localhost:4502/content/birdnest-market/$l/jcr:content/root/$n"; done; done
```

Log file of the project code on the author: `crx-quickstart/logs/birdnest-market.log`.
