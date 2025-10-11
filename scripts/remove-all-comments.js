const fs = require('fs');
const path = require('path');

function removeAllComments(content) {
  content = content.replace(/\/\*\*[\s\S]*?\*\//g, '');
  content = content.replace(/\/\*[\s\S]*?\*\//g, '');
  content = content.replace(/^\s*\/\/.*$/gm, '');
  content = content.replace(/\n\s*\n\s*\n+/g, '\n\n');
  content = content.trim() + '\n';
  
  return content;
}

function processFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const cleaned = removeAllComments(content);
    
    if (content !== cleaned) {
      fs.writeFileSync(filePath, cleaned);
      console.log(`✅ ${filePath}`);
      return true;
    }
  } catch (err) {
    console.error(`❌ Error processing ${filePath}:`, err.message);
  }
  return false;
}

function findFiles(dir, extensions) {
  let results = [];
  try {
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        results = results.concat(findFiles(filePath, extensions));
      } else {
        const ext = path.extname(file);
        if (extensions.includes(ext)) {
          results.push(filePath);
        }
      }
    }
  } catch (err) {
    console.error(`Error reading directory ${dir}:`, err.message);
  }
  
  return results;
}

console.log('🧹 Removing ALL comments from source files...\n');

const sourceFiles = findFiles('src', ['.ts', '.tsx', '.js', '.jsx']);
const rootFiles = ['functions.js', 'webpack.config.js'].filter(f => fs.existsSync(f));
const allFiles = [...sourceFiles, ...rootFiles];

let cleaned = 0;
for (const file of allFiles) {
  if (processFile(file)) cleaned++;
}

console.log(`\n📊 Summary:`);
console.log(`   Processed: ${allFiles.length} files`);
console.log(`   Cleaned: ${cleaned} files`);
console.log('\n🎉 All comments removed!');
