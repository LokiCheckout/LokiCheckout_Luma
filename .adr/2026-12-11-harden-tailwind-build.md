# Restrict the Tailwind build to module folders

- Date: 2026-12-11
- Status: Accepted

## Context
The Tailwind build in `view/frontend/tailwind/` combines CSS from all Loki Checkout modules listed in
`app/etc/loki-checkout.json`. The PostCSS plugin `postcss-plugin/magento-module-import.js` resolved each
module `path` and every `@import` inside a module CSS file without any checks. A module CSS file could
therefore use `@import "../../../../app/etc/<file>"` (or a symlink) to copy any readable file into the
public `web/css/tailwind.css`. A recursive `@import` crashed the build with a stack overflow. When no
Magento root was found, `lib/magento-root.js` stopped the build with exit code 0, so a failing build looked
successful.

## Decision
- Add `lib/module-paths.js`, used by both `tailwind.config.js` and the PostCSS plugin. A module path is
  accepted only if it resolves (after symlinks) to a folder that contains `registration.php` and that is not
  the Magento root itself. Modules outside the Magento root (for instance symlinked path repositories) keep
  working. Invalid entries are skipped with a warning.
- In the PostCSS plugin, resolve every `@import` to its real path and only include it when it is a `.css`
  file inside the module folder of the importing module. Recursive imports are skipped with a warning.
- `lib/magento-root.js` exits with code 1 on errors, and `MAGENTO_ROOT` must point to a folder with
  `app/etc/di.xml`; an invalid value no longer falls back silently to auto-detection.

## Consequences
- Backward compatibility: CSS that a module pulled in from outside its own folder is no longer included.
  No Loki module did this.
- Templates, layout, PHP, DI and configuration: unchanged. The change only affects building
  `web/css/tailwind.css`.
- Behavior: the generated CSS is unchanged for valid modules. Builds with an invalid `MAGENTO_ROOT` or no
  Magento root now fail with exit code 1.

## Upgrade notes
Modules adding CSS to the Luma Tailwind build must keep all imported CSS files inside their own module
folder.
