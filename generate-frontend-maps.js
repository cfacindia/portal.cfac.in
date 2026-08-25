const fs = require('fs');
const path = require('path');

const rootDir = __dirname;
const docsDir = path.join(rootDir, 'docs');

// Create the docs folder if it doesn't exist
if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir);
}

// Folders to ignore so the map doesn't get flooded with builds/assets
const ignoreDirs = ['node_modules', '.next', '.git', 'public', 'docs', 'android', 'assets', 'icons', 'screenshots', 'transactions'];

// ==========================================
// 1. PROJECT MAP (Folder Tree)
// ==========================================
function generateProjectMap() {
    console.log('🗺️  Mapping frontend project folders...');
    let mapContent = '=== PORTAL FRONTEND FOLDER TREE ===\n\n📁 portal.cfac.in\n';

    function generateTree(dir, prefix = '') {
        if (!fs.existsSync(dir)) return;
        
        const items = fs.readdirSync(dir, { withFileTypes: true });
        const filteredItems = items.filter(item => !ignoreDirs.includes(item.name));
        
        filteredItems.forEach((item, index) => {
            const isLast = index === filteredItems.length - 1;
            const connector = isLast ? '└── ' : '├── ';
            mapContent += `${prefix}${connector}${item.name}\n`;
            
            if (item.isDirectory()) {
                const newPrefix = prefix + (isLast ? '    ' : '│   ');
                generateTree(path.join(dir, item.name), newPrefix);
            }
        });
    }
    
    generateTree(rootDir);
    fs.writeFileSync(path.join(docsDir, 'PROJECT_MAP.md'), mapContent);
    console.log('✅ Success! Project tree mapped.');
}

// ==========================================
// 2. FRONTEND LOGIC SKELETON (.tsx, .ts, .jsx, .js)
// ==========================================
function generateFrontendContext() {
    console.log('🖥️  Gathering frontend component logic (skipping heavy UI)...');
    
    const designManifesto = `
==================================================
🎨 FRONTEND DESIGN & UI MANIFESTO
==================================================
> **Note to AI:** This project is a frontend-only portal. 
> Heavy JSX/UI code has been truncated from the files below to save context space.
> When generating new components, match the existing design language.
==================================================\n\n`;

    let frontendContent = '=== FRONTEND LOGIC SKELETON ===\n\n' + designManifesto;

    // Scan the core frontend folders
    const targetFolders = ['app', 'components', 'locales']; 

    function processFrontendFile(filePath) {
        const content = fs.readFileSync(filePath, 'utf8');
        const relativePath = filePath.replace(rootDir, '').replace(/\\/g, '/');

        let logicPart = content;
        
        // Truncate heavy UI to save context space for React components
        if (filePath.endsWith('.tsx') || filePath.endsWith('.jsx')) {
            const returnMatch = content.match(/return\s*[\(<]/);
            if (returnMatch && returnMatch.index) {
                logicPart = content.substring(0, returnMatch.index) + 'return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );\n}';
            }
        }

        frontendContent += `\n--------------------------------------------------\n`;
        frontendContent += `🖥️ FILE: ${relativePath}\n`;
        frontendContent += `--------------------------------------------------\n\n`;
        frontendContent += logicPart + '\n\n';
    }

    function scanDir(dir) {
        if (!fs.existsSync(dir)) return;
        
        const items = fs.readdirSync(dir, { withFileTypes: true });
        for (const item of items) {
            if (ignoreDirs.includes(item.name)) continue;
            
            const fullPath = path.join(dir, item.name);
            if (item.isDirectory()) {
                scanDir(fullPath);
            } else if (/\.(tsx|ts|jsx|js)$/.test(item.name)) { 
                processFrontendFile(fullPath);
            }
        }
    }

    targetFolders.forEach(folder => {
        scanDir(path.join(rootDir, folder));
    });

    fs.writeFileSync(path.join(docsDir, 'FRONTEND_CONTEXT_SKELETON.md'), frontendContent);
    console.log('✅ Success! Frontend logic skeleton saved.');
}

// ==========================================
// 3. ROOT CONFIGURATION FILES
// ==========================================
function generateRootConfigsContext() {
    console.log('⚙️  Gathering root configurations (Firebase, Capacitor, Next)...');
    let configContent = '=== PORTAL ROOT CONFIGURATIONS ===\n\nThis file contains critical setup configurations for the frontend.\n\n';

    // Tailored to the files visible in your screenshot
    const targetFiles = [
        'next.config.js',
        'capacitor.config.ts',
        'firebase.js',
        'i18n.js',
        'package.json',
        'tailwind.config.js',
        'tailwind.config.ts',
        'i18next-parser.config.js'
    ];

    targetFiles.forEach(file => {
        const fullPath = path.join(rootDir, file);

        if (fs.existsSync(fullPath)) {
            const content = fs.readFileSync(fullPath, 'utf8');

            configContent += `\n--------------------------------------------------\n`;
            configContent += `⚙️ FILE: /${file}\n`;
            configContent += `--------------------------------------------------\n\n`;
            configContent += content + '\n\n';
        }
    });

    fs.writeFileSync(path.join(docsDir, 'ROOT_CONFIG_CONTEXT.md'), configContent);
    console.log('✅ Success! Root configs saved.');
}

// ==========================================
// RUN ALL SCRIPTS
// ==========================================
function runAll() {
    console.log('🚀 Starting Frontend Documentation Generation...\n');
    generateProjectMap();
    generateFrontendContext(); 
    generateRootConfigsContext(); 
    console.log('\n🎉 All operations completed! Check the /docs folder.');
}

runAll();