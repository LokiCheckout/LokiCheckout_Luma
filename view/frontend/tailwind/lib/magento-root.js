const fs = require('fs');
const path = require('path');

const isMagentoRoot = (dir) => fs.existsSync(path.join(dir, 'app', 'etc', 'di.xml'));

function getMagentoRoot(startDir = process.cwd()) {
    let dir = fs.existsSync(startDir) ? fs.realpathSync(startDir) : path.resolve(startDir);

    if (isMagentoRoot(dir)) {
        return dir;
    }

    const parent = path.dirname(dir);
    if (parent === dir) {
        return null;
    }

    return getMagentoRoot(parent);
}

module.exports = () => {
    if (process.env.MAGENTO_ROOT) {
        if (!fs.existsSync(process.env.MAGENTO_ROOT) || !isMagentoRoot(process.env.MAGENTO_ROOT)) {
            console.error('MAGENTO_ROOT is not a Magento root: ' + process.env.MAGENTO_ROOT);
            process.exit(1);
        }

        return fs.realpathSync(process.env.MAGENTO_ROOT);
    }

    const magentoRoot = getMagentoRoot();
    if (!magentoRoot) {
        console.error('No Magento root defined');
        process.exit(1);
    }

    return magentoRoot;
}
