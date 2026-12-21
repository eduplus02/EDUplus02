// faz1.txt dosyasını okuyup dosyalara böler
// Kullanım: node bol.js

const fs = require('fs');
const path = require('path');

const INPUT_FILE = 'faz1.txt';

if (!fs.existsSync(INPUT_FILE)) {
  console.error(`❌ HATA: "${INPUT_FILE}" bulunamadı!`);
  console.error('Lütfen önce faz1.txt dosyasını oluşturun.');
  process.exit(1);
}

const content = fs.readFileSync(INPUT_FILE, 'utf-8');

// === DOSYA: path === formatındaki başlıkları yakala
const pattern = /=== DOSYA: (.+?) ===\r?\n([\s\S]*?)(?=\r?\n=== DOSYA:|\s*$)/g;
const matches = [...content.matchAll(pattern)];

if (matches.length === 0) {
  console.error('❌ HATA: Hiçbir "=== DOSYA: ... ===" başlığı bulunamadı!');
  console.error('faz1.txt içeriğini kontrol edin.');
  process.exit(1);
}

console.log(`📦 ${matches.length} dosya bulundu. Yedekleniyor...\n`);

let success = 0;
let failed = 0;
const backupDir = `backup-${Date.now()}`;

for (const match of matches) {
  const filePath = match[1].trim();
  const fileContent = match[2].trimEnd() + '\n';

  try {
    // Eski dosya varsa yedekle
    if (fs.existsSync(filePath)) {
      const backupPath = path.join(backupDir, filePath);
      fs.mkdirSync(path.dirname(backupPath), { recursive: true });
      fs.copyFileSync(filePath, backupPath);
    }

    // Klasörü oluştur (yoksa)
    fs.mkdirSync(path.dirname(filePath), { recursive: true });

    // Dosyayı yaz
    fs.writeFileSync(filePath, fileContent, 'utf-8');
    console.log(`✅ ${filePath}`);
    success++;
  } catch (err) {
    console.error(`❌ ${filePath} — HATA: ${err.message}`);
    failed++;
  }
}

console.log(`\n${'='.repeat(50)}`);
console.log(`✅ Başarılı: ${success} dosya`);
if (failed > 0) console.log(`❌ Başarısız: ${failed} dosya`);
if (fs.existsSync(backupDir)) {
  console.log(`📁 Yedek: ${backupDir}/`);
}
console.log(`${'='.repeat(50)}`);
console.log(`\n🎉 Tamamlandı! Şimdi "npm run dev" ile uygulamayı başlatın.\n`);