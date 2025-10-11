const fs = require('fs');
const path = require('path');

function removeComments(content) {
  // Remove single-line comments but keep @customfunction JSDoc
  content = content.replace(/^(\s*)\/\/(?!.*@customfunction).*$/gm, '');
  
  // Remove multi-line comments but keep JSDoc for custom functions
  content = content.replace(/\/\*\*[\s\S]*?@customfunction[\s\S]*?\*\//g, (match) => match);
  content = content.replace(/\/\*(?!\*)[\s\S]*?\*\//g, '');
  
  // Remove empty lines (more than 2 consecutive)
  content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
  
  return content;
}

function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const cleaned = removeComments(content);
  
  if (content !== cleaned) {
    fs.writeFileSync(filePath, cleaned);
    console.log(`✅ Cleaned: ${filePath}`);
    return true;
  }
  return false;
}

function findFiles(dir, extensions) {
  let results = [];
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
  
  return results;
}

console.log('🧹 Removing comments from source files...\n');

const sourceFiles = findFiles('src', ['.ts', '.tsx', '.js', '.jsx']);
let cleaned = 0;

for (const file of sourceFiles) {
  if (processFile(file)) {
    cleaned++;
  }
}

console.log(`\n✅ Processed ${sourceFiles.length} files`);
console.log(`✅ Cleaned ${cleaned} files`);
console.log('\n🎉 Done!');
