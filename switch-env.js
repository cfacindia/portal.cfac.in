const fs = require('fs');
const path = require('path');

const mode = process.argv[2] ? process.argv[2].toLowerCase() : 'status';

const LIVE_URL = 'https://cfac.in/api';
const LOCAL_URL = 'http://localhost:5000/api';

const ENV_LOCAL_PATH = path.resolve('.env.local');
const MANIFEST_PATH = path.resolve('.env-switch-manifest.json');

function getAllFrontendFiles(dir, files = []) {
    fs.readdirSync(dir).forEach(file => {
        const full = path.join(dir, file);
        if (fs.statSync(full).isDirectory()) {
            if (file !== 'node_modules' && file !== '.next' && file !== '.git') {
                getAllFrontendFiles(full, files);
            }
        } else if (file.endsWith('.js') || file.endsWith('.jsx') || file.endsWith('.ts') || file.endsWith('.tsx')) {
            files.push(full);
        }
    });
    return files;
}

if (mode === 'status') {
    let currentEnv = 'Unknown';
    if (fs.existsSync(ENV_LOCAL_PATH)) {
        const envContent = fs.readFileSync(ENV_LOCAL_PATH, 'utf8');
        currentEnv = envContent.includes('localhost:5000') ? 'LOCAL (http://localhost:5000/api)' : 'LIVE (https://cfac.in/api)';
    }
    console.log(`\n==============================================`);
    console.log(`  CFAC ENVIRONMENT STATUS: ${currentEnv}`);
    console.log(`==============================================`);
    console.log(`Usage:`);
    console.log(`  node switch-env.js local  -> Connects frontend to local test backend & copy database`);
    console.log(`  node switch-env.js live   -> Reverts frontend back to live cPanel backend`);
    process.exit(0);
}

if (mode === 'local') {
    console.log(`\n🔄 Switching Frontend to LOCAL TEST ENVIRONMENT (http://localhost:5000/api)...`);

    // 1. Update .env.local
    let envContent = `NEXT_PUBLIC_CFAC_API=${LOCAL_URL}\nNEXT_PUBLIC_NOVAMSG_URL=https://localhost:3000\n`;
    fs.writeFileSync(ENV_LOCAL_PATH, envContent, 'utf8');
    console.log(`✔ Updated .env.local -> ${LOCAL_URL}`);

    // 2. Scan and replace in app/ directory
    const files = getAllFrontendFiles('app');
    let changedFiles = [];

    files.forEach(f => {
        const content = fs.readFileSync(f, 'utf8');
        if (content.includes(LIVE_URL)) {
            const updated = content.replaceAll(LIVE_URL, LOCAL_URL);
            fs.writeFileSync(f, updated, 'utf8');
            changedFiles.push(f);
        }
    });

    fs.writeFileSync(MANIFEST_PATH, JSON.stringify({
        mode: 'local',
        switched_at: new Date().toISOString(),
        files_modified: changedFiles
    }, null, 2), 'utf8');

    console.log(`✔ Replaced live API URL in ${changedFiles.length} frontend files with local URL.`);
    console.log(`\n🎉 DONE! Frontend is now pointing to LOCAL TEST BACKEND on port 5000.`);
    console.log(`Copy database: cfacijgr_smart-school-copy is active.`);
    console.log(`Run 'node switch-env.js live' anytime to revert back instantly.\n`);
    process.exit(0);
}

if (mode === 'live') {
    console.log(`\n🔄 Reverting Frontend to PRODUCTION LIVE ENVIRONMENT (https://cfac.in/api)...`);

    // 1. Update .env.local
    let envContent = `NEXT_PUBLIC_CFAC_API=${LIVE_URL}\nNEXT_PUBLIC_NOVAMSG_URL=https://localhost:3000\n`;
    fs.writeFileSync(ENV_LOCAL_PATH, envContent, 'utf8');
    console.log(`✔ Reverted .env.local -> ${LIVE_URL}`);

    // 2. Scan and replace back in app/ directory
    const files = getAllFrontendFiles('app');
    let revertedCount = 0;

    files.forEach(f => {
        const content = fs.readFileSync(f, 'utf8');
        if (content.includes(LOCAL_URL)) {
            const updated = content.replaceAll(LOCAL_URL, LIVE_URL);
            fs.writeFileSync(f, updated, 'utf8');
            revertedCount++;
        }
    });

    if (fs.existsSync(MANIFEST_PATH)) {
        fs.unlinkSync(MANIFEST_PATH);
    }

    console.log(`✔ Reverted ${revertedCount} frontend files back to ${LIVE_URL}.`);
    console.log(`\n🎉 DONE! Frontend is now pointing back to LIVE PRODUCTION cPanel.\n`);
    process.exit(0);
}
