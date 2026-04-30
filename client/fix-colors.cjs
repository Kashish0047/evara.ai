const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

walkDir(srcDir, function(filePath) {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.css') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Replace hardcoded dark background values
    content = content.replace(/rgba\(10,\s*10,\s*15,\s*0\.\d+\)/g, 'var(--bg-card)');
    content = content.replace(/#1A1A2E/gi, 'var(--bg-card)');
    
    // Replace rgba(255,255,255,...) in background with var(--bg-overlay)
    content = content.replace(/background:\s*'rgba\(255,\s*255,\s*255,\s*0\.0[2-9]\)'/g, "background: 'var(--bg-overlay)'");
    content = content.replace(/background:\s*'rgba\(255,\s*255,\s*255,\s*0\.1\)'/g, "background: 'var(--bg-overlay-hover)'");
    // Also without quotes for css or template literals
    content = content.replace(/background:\s*rgba\(255,\s*255,\s*255,\s*0\.0[2-9]\)/g, "background: var(--bg-overlay)");
    content = content.replace(/background:\s*rgba\(255,\s*255,\s*255,\s*0\.1\)/g, "background: var(--bg-overlay-hover)");

    // Replace rgba(255,255,255,...) in border with var(--border)
    content = content.replace(/border(Bottom|Top|Right|Left)?:\s*'(.*?)rgba\(255,\s*255,\s*255,\s*0\.0[1-9]\)'/g, "border$1: '$2var(--border)'");
    content = content.replace(/border(Bottom|Top|Right|Left)?:\s*'(.*?)rgba\(255,\s*255,\s*255,\s*0\.1\)'/g, "border$1: '$2var(--border)'");
    // Also without quotes
    content = content.replace(/border(Bottom|Top|Right|Left)?:\s*(.*?)rgba\(255,\s*255,\s*255,\s*0\.0[1-9]\)/g, "border$1: $2var(--border)");
    content = content.replace(/border(Bottom|Top|Right|Left)?:\s*(.*?)rgba\(255,\s*255,\s*255,\s*0\.1\)/g, "border$1: $2var(--border)");

    // Fix the background in chat overlay which was rgba(10,10,15,0.6)
    // Actually it already got replaced with var(--bg-card) which is fine.

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed', filePath);
    }
  }
});
