const fs = require('fs');
const path = require('path');

// The directory where this script is located
const targetDirectory = __dirname;
// The output file that will be generated
const outputFile = path.join(targetDirectory, 'CFAC_Exam_System_Compiled.txt');

// Function to recursively get all files in a directory
const getAllFiles = (dirPath, arrayOfFiles) => {
    const files = fs.readdirSync(dirPath);
    arrayOfFiles = arrayOfFiles || [];

    files.forEach((file) => {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
        } else {
            // Only grab React files (.jsx, .js) and ignore the script itself
            if ((file.endsWith('.jsx') || file.endsWith('.js')) && file !== 'compile_code.js') {
                arrayOfFiles.push(fullPath);
            }
        }
    });

    return arrayOfFiles;
};

// Main execution block
try {
    console.log('🔍 Scanning directory for exam system files...');
    const allFiles = getAllFiles(targetDirectory);
    
    if (allFiles.length === 0) {
        console.log('⚠️ No .jsx or .js files found to compile.');
        process.exit();
    }

    // Initialize the output file with a header
    let compiledContent = `=========================================================================\n`;
    compiledContent += `CFAC ANNUAL EXAM MANAGEMENT SYSTEM - SOURCE CODE COMPILATION\n`;
    compiledContent += `Generated on: ${new Date().toLocaleString('en-IN')}\n`;
    compiledContent += `=========================================================================\n\n`;

    // Loop through each file, read its contents, and append it
    allFiles.forEach((filePath) => {
        const relativePath = path.relative(targetDirectory, filePath);
        const fileContent = fs.readFileSync(filePath, 'utf8');
        
        compiledContent += `\n\n/************************************************************************\n`;
        compiledContent += ` * FILE: /app/dashboard/annual-exams/${relativePath.replace(/\\/g, '/')}\n`;
        compiledContent += ` ************************************************************************/\n\n`;
        compiledContent += fileContent;
    });

    // Write everything to the final text file
    fs.writeFileSync(outputFile, compiledContent, 'utf8');
    
    console.log(`✅ Success! Compiled ${allFiles.length} files into -> CFAC_Exam_System_Compiled.txt`);
    
} catch (error) {
    console.error('❌ An error occurred while compiling:', error);
}