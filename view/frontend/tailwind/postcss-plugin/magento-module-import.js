const fs = require('fs');
const path = require("path");
const magentoRootResolver = require('../lib/magento-root');
const {isInside, getLokiCheckoutModules} = require('../lib/module-paths');
const magentoRoot = magentoRootResolver();

const lokiCheckoutModules = getLokiCheckoutModules(magentoRoot);

const getModuleCss = (moduleFile) => {
    let allModuleCss = '';
    lokiCheckoutModules.forEach(module => {
        if (!module.enabled) {
            return;
        }

        const moduleCss = readCss(path.resolve(module.path, moduleFile), module.path, new Set());
        if (moduleCss) {
            allModuleCss = allModuleCss + moduleCss;
        }
    });

    return allModuleCss;
}

const readCss = (cssFile, moduleDir, importStack) => {
    if (!fs.existsSync(cssFile)) {
        return;
    }

    const realCssFile = fs.realpathSync(cssFile);
    if (!isInside(moduleDir, realCssFile) || path.extname(realCssFile) !== '.css') {
        console.warn('Skipping CSS import outside of module folder "' + moduleDir + '": ' + cssFile);
        return;
    }

    if (importStack.has(realCssFile)) {
        console.warn('Skipping recursive CSS import: ' + realCssFile);
        return;
    }

    let css = fs.readFileSync(realCssFile).toString();
    if (!css) {
        return;
    }

    importStack.add(realCssFile);

    const cssFolder = path.dirname(realCssFile);
    const importRegex = /@import\s+(?:url\()?['"]?([^'"\)]+)['"]?\)?\s*;/gi;

    const matches = [...css.matchAll(importRegex)];
    if (matches && matches.length > 0) {
        matches.forEach(match => {
            const importFile = match[1];
            const importCss = readCss(path.resolve(cssFolder, importFile), moduleDir, importStack);
            if (importCss) {
                css = css.replace(match[0], importCss);
            } else {
                css = css.replace(match[0], '');
            }
        });
    }

    importStack.delete(realCssFile);

    return css;
}

module.exports = (opts = {}) => {
    return {
        postcssPlugin: 'YireoPostCssMagentoImport',
        Once (root) {
            root.walkAtRules('magento-module-import', atRule => {
                const moduleFile = atRule.params.replace(/"/g, '').trim();
                const moduleCss = getModuleCss(moduleFile);
                if (moduleCss) {
                    atRule.replaceWith(moduleCss);
                } else {
                    atRule.replaceWith('');
                }
            });
        },
    }
}

module.exports.postcss = true
