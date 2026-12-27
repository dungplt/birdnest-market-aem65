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
- AEM installs the inner packages after Maven ends. Wait some seconds before you open a page.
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

The tests use the local AEM defaults. Set `AEM_URL`, `AEM_USER`, and `AEM_PASSWORD` for another
author.

## 6. Add a text in two languages

1. Add the key to `en.json` and `vi.json` in
   `aem-common/ui.apps/src/main/content/jcr_root/apps/birdnest-common/i18n`. Start the key with
   `birdnest.`.
2. Use it in HTL: `${'birdnest.my.key' @ i18n, locale=currentPage.language.toString}`.
3. Deploy `aem-common`.

The language comes from the page (`jcr:language`), not from the browser.

## 7. Common problems

| Problem | Cause and fix |
| --- | --- |
| `Run Maven with JDK 11.` | Set `JAVA_HOME` to a JDK 11. |
| The deploy shows an upload error, for example `response=Created` or `Missing response status information`, and then `Retry upload` | AEM was still busy with the package before. The retry is normal. If the build ends with `BUILD SUCCESS`, there is nothing to do. |
| Package Manager shows a missing dependency | Install the Core WCM Components, or deploy `aem-common` first. |
| A change in `ui.content` does not appear | A deploy does not overwrite pages that exist, so your edits stay. Delete the page in AEM, then deploy again. |
| The site address shows "This page redirects to" | You are in edit mode. Add `?wcmmode=disabled` to the address. |

Log file of the project code on the author: `crx-quickstart/logs/birdnest-market.log`.
