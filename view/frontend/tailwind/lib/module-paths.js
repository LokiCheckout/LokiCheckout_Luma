const fs = require('fs');
const path = require('path');

const isInside = (parentDir, childPath) => {
    const relative = path.relative(parentDir, childPath);
    return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
};

const resolveModulePath = (magentoRoot, modulePath) => {
    if (typeof modulePath !== 'string' || modulePath === '') {
        return null;
    }

    const absolutePath = path.resolve(magentoRoot, modulePath);
    if (!fs.existsSync(absolutePath)) {
        return null;
    }

    const realPath = fs.realpathSync(absolutePath);
    if (!fs.statSync(realPath).isDirectory()) {
        return null;
    }

    if (realPath === fs.realpathSync(magentoRoot)) {
        return null;
    }

    if (!fs.existsSync(path.join(realPath, 'registration.php'))) {
        return null;
    }

    return realPath;
};

const getLokiCheckoutModules = (magentoRoot) => {
    const jsonFile = path.join(magentoRoot, 'app', 'etc', 'loki-checkout.json');
    if (!fs.existsSync(jsonFile)) {
        throw new Error('Could not find file "app/etc/loki-checkout.json"');
    }

    const modules = JSON.parse(fs.readFileSync(jsonFile).toString());
    if (!Array.isArray(modules)) {
        throw new Error('File "app/etc/loki-checkout.json" does not contain a list of modules');
    }

    const validModules = [];
    modules.forEach(module => {
        const modulePath = resolveModulePath(magentoRoot, module && module.path);
        if (!modulePath) {
            console.warn('Skipping module "' + (module && module.name) + '" with invalid path: ' + (module && module.path));
            return;
        }

        validModules.push({...module, path: modulePath});
    });

    return validModules;
};

module.exports = {isInside, resolveModulePath, getLokiCheckoutModules};
